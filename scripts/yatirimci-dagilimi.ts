/**
 * Yatırımcı dağılımı toplayıcısı (fonbulucu). Kampanya sayfasından campaignId, alınan yatırım ve yatırımcı sayısını,
 * yatırım ucundan (100'erli) tam listeyi okur; src/data/yatirimci-dagilimi/fonbulucu/<KOD>.json'a isimsiz özet yazar.
 * Yatırımcı adı yalnız bellekte, kurumsal tespiti için bir an yaşar: dosyaya, loga, çıktıya hiçbir biçimde gitmez.
 * Biten kampanyanın özeti dondurulur; --yenile ile yeniden çekilir. Commit ve push yapmaz.
 * Tasarım: docs/superpowers/specs/2026-10-20-yatirimci-dagilimi-design.md.
 *
 * Kullanım: npm run yatirimci -- 2PJ82S [BASKA1 ...] [--yenile]
 *          npm run yatirimci -- --takip   (18:00 kapanışı: takipteki aktif fonbulucu kampanyaları ve sürmekte olan özetler)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fonbulucu } from './kampanya-kesfi/platformlar/fonbulucu.ts';
import { kurumsalMi, ozetle, type Yatirim, type YatirimciOzeti } from '../src/lib/yatirimci-dagilimi.ts';

const KOK = 'https://invest.fonbulucu.com';
const DIZIN = fileURLToPath(new URL('../src/data/yatirimci-dagilimi/fonbulucu/', import.meta.url));
const BEKLE_MS = 800;
const SAYFA_SINIRI = 200; // 20.000 yatırım; aşılırsa yarım özet yazılmaz.

const TAKIP = fileURLToPath(new URL('../src/data/kampanya-takip.json', import.meta.url));
const KOD = /^[A-Z0-9]{4,10}$/;

/**
 * Kapanışta toplanacak kodlar: takipte aktif görünen fonbulucu kampanyaları ile özeti "sürüyor" olanlar
 * (kampanya takipten düşse de son hâli çekilip dondurulsun diye). Sıralı, tekrarsız.
 */
export function takipKodlari(takip: { kampanyalar: Array<{ platform: string; url: string; durum: string }> }, ozetDurumlari: Record<string, string>): string[] {
  const kodlar = new Set<string>();
  for (const k of takip.kampanyalar) {
    const kod = k.url.match(/\/kampanya\/([A-Za-z0-9]+)(?=[/?#]|$)/)?.[1];
    if (k.platform === 'fonbulucu' && k.durum === 'aktif' && kod && KOD.test(kod)) kodlar.add(kod);
  }
  for (const [kod, durum] of Object.entries(ozetDurumlari)) if (durum === 'suruyor' && KOD.test(kod)) kodlar.add(kod);
  return [...kodlar].sort();
}

const sayi = (s: string | undefined) => (s ? Number(s.replace(/\D/g, '')) : null);

/** Kampanya sayfasından kimlik ve platform rakamları. */
export function sayfaOku(html: string): { campaignId: number | null; platformToplami: number | null; platformYatirimci: number | null; bitti: boolean } {
  const tutarlar = html.match(/Alınan Yatırım<\/li>\s*<\/ul>\s*<ul>\s*<li>₺\s*([\d.]+)<\/li>[\s\S]*?<li>₺\s*([\d.]+)<\/li>/);
  return {
    campaignId: sayi(html.match(/campaignId:\s*(\d+)/)?.[1]),
    platformToplami: sayi(tutarlar?.[2]),
    platformYatirimci: sayi(html.match(/([\d.]+)\s+Yatırımcı Pay Aldı/)?.[1]),
    bitti: fonbulucu.detay(html).bitti,
  };
}

/** Yatırım ucunun bir HTML parçası: tarih "GG.AA.YYYY SS:DD", tutar "₺ 1.000". Ad yalnız kurumsal bayrağına dönüşür. */
export function yatirimOku(parca: string): Yatirim {
  const metin = (sinif: string) => parca.match(new RegExp(`class="${sinif}"[^>]*>([^<]*)<`))?.[1].trim() ?? '';
  const tarih = metin('inv-date').match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):\d{2})?/);
  const tutar = sayi(metin('inv-amount'));
  if (!tarih || tutar === null) throw new Error('yatırım kaydı okunamadı (biçim değişmiş olabilir)');
  return {
    gun: `${tarih[3]}-${tarih[2]}-${tarih[1]}`,
    ...(tarih[4] !== undefined && { saat: Number(tarih[4]) }),
    tutar,
    kurumsal: kurumsalMi(metin('inv-title')),
  };
}

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getir(url: string): Promise<Response> {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (kifobu)' } });
  if (!r.ok) throw new Error(`${r.status} ${new URL(url).pathname}`);
  return r;
}

async function topla(kod: string): Promise<YatirimciOzeti> {
  const sayfa = sayfaOku(await (await getir(`${KOK}/kampanya/${kod}`)).text());
  if (!sayfa.campaignId) throw new Error(`${kod}: campaignId okunamadı`);
  const yatirimlar: Yatirim[] = [];
  let offset = 0;
  for (let i = 0; ; i++) {
    if (i >= SAYFA_SINIRI) throw new Error(`${kod}: sayfa sınırı aşıldı`);
    const j = (await (await getir(`${KOK}/Api/campaign/profile/investments?offset=${offset}&campaignId=${sayfa.campaignId}`)).json()) as {
      data?: { more: boolean; investments: string[] };
    };
    if (!j.data || !Array.isArray(j.data.investments)) throw new Error(`${kod}: yatırım ucu beklenmeyen yanıt verdi`);
    yatirimlar.push(...j.data.investments.map(yatirimOku));
    offset += j.data.investments.length;
    if (!j.data.more || !j.data.investments.length) break;
    await bekle(BEKLE_MS);
  }
  return ozetle(yatirimlar, {
    kampanyaKodu: kod,
    platform: 'fonbulucu',
    campaignId: sayfa.campaignId,
    durum: sayfa.bitti ? 'bitti' : 'suruyor',
    platformToplami: sayfa.platformToplami,
    platformYatirimci: sayfa.platformYatirimci,
  });
}

async function main() {
  const yenile = process.argv.includes('--yenile');
  fs.mkdirSync(DIZIN, { recursive: true });
  const kodlar = process.argv.includes('--takip')
    ? takipKodlari(
        JSON.parse(fs.readFileSync(TAKIP, 'utf8')),
        Object.fromEntries(
          fs
            .readdirSync(DIZIN)
            .filter((f) => f.endsWith('.json'))
            .map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIZIN, f), 'utf8')).durum]),
        ),
      )
    : process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!process.argv.includes('--takip') && (!kodlar.length || kodlar.some((k) => !KOD.test(k)))) {
    console.error('Kullanım: npm run yatirimci -- <KAMPANYA_KODU> [...] [--yenile] | --takip');
    process.exit(2);
  }
  let hata = 0;
  for (const kod of kodlar) {
    const dosya = path.join(DIZIN, `${kod}.json`);
    if (!yenile && fs.existsSync(dosya) && JSON.parse(fs.readFileSync(dosya, 'utf8')).durum === 'bitti') {
      console.log(`${kod}: bitti, dondurulmuş (yeniden çekmek için --yenile)`);
      continue;
    }
    try {
      const o = await topla(kod);
      fs.writeFileSync(dosya, JSON.stringify(o, null, 1) + '\n');
      console.log(`${kod}: ${o.yatirimSayisi} yatırım, ₺${o.toplam}, HHI ${o.hhi}${o.uyari ? ` — UYARI: ${o.uyari} (bölüm yayımlanmaz)` : ''}`);
    } catch (e) {
      const m = (e as Error).message;
      // Yeni açılmış kampanyada liste boş olabilir: hata değil, özet yazılmaz.
      if (m.endsWith('yatırım yok')) console.log(`${kod}: henüz yatırım yok, atlandı`);
      else {
        hata++;
        console.error(`${kod}: ${m}`);
      }
    }
    await bekle(BEKLE_MS);
  }
  process.exit(hata ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
