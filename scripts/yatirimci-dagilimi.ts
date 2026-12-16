/**
 * Yatırımcı dağılımı toplayıcısı (fonbulucu). Kampanya sayfasından campaignId, alınan yatırım ve yatırımcı sayısını,
 * yatırım ucundan (100'erli) tam listeyi okur; src/data/yatirimci-dagilimi/fonbulucu/<KOD>.json'a isimsiz özet yazar.
 * Yatırımcı adı yalnız bellekte, kurumsal tespiti için bir an yaşar: dosyaya, loga, çıktıya hiçbir biçimde gitmez.
 * Biten kampanyanın özeti dondurulur; --yenile ile yeniden çekilir. Commit ve push yapmaz.
 * Tasarım: docs/superpowers/specs/2026-10-20-yatirimci-dagilimi-design.md.
 *
 * Kullanım: npm run yatirimci -- 2PJ82S [BASKA1 ...] [--yenile]
 *          npm run yatirimci -- --takip   (18:00 kapanışı: takipteki aktif fonbulucu kampanyaları ve sürmekte olan özetler)
 *          npm run yatirimci -- --gecmis 2025-01-01   (o günden sonra başlamış kapanmış fonbulucu kampanyaları; karşılaştırma için)
 * Proxy: YATIRIMCI_PROXYLER="http://a:8080,http://b:8080" (platformun izniyle); engelde sıradakine geçilir.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fonbulucu } from './kampanya-kesfi/platformlar/fonbulucu.ts';
import { metne } from './kampanya-kesfi/ayristir.ts';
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

const GECMIS = fileURLToPath(new URL('../src/data/kampanya-gecmis.json', import.meta.url));

/** Kapanmış kampanya kayıtlarından, verilen günden sonra başlamış fonbulucu kampanyalarının kodları. */
export function gecmisKodlari(kampanyalar: Array<{ platform: string; url: string | null; baslangic: string }>, bas: string): string[] {
  const kodlar = new Set<string>();
  for (const k of kampanyalar) {
    const kod = k.url?.match(/\/kampanya\/([A-Za-z0-9]+)(?=[/?#]|$)/)?.[1];
    if (k.platform === 'fonbulucu' && k.baslangic >= bas && kod && KOD.test(kod)) kodlar.add(kod);
  }
  return [...kodlar].sort();
}

const sayi = (s: string | undefined) => (s ? Number(s.replace(/\D/g, '')) : null);

const gun = (t: string | undefined) => {
  const m = t?.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
};

/** Kampanya sayfasından kimlik ve platform rakamları. */
export function sayfaOku(html: string): {
  campaignId: number | null;
  platformToplami: number | null;
  platformYatirimci: number | null;
  platformNitelikli: number | null;
  hedef: number | null;
  bitis: string | null;
  onTalep: { kisi: number; tutar: number } | null;
  bitti: boolean;
} {
  const tutarlar = html.match(/Alınan Yatırım<\/li>\s*<\/ul>\s*<ul>\s*<li>₺\s*([\d.]+)<\/li>[\s\S]*?<li>₺\s*([\d.]+)<\/li>/);
  const d = fonbulucu.detay(html);
  const t = metne(html);
  // Ön talep yalnız girişimin tanıtım metninde geçer: "... için 1838 yatırımcı toplam 24.710.500TL ön talep bildirmiştir".
  const ot = t.match(/(\d[\d.]*)\s+yatırımcı\s+toplam\s+(\d[\d.]*)\s*(?:TL|₺)\s+ön\s+talep/i);
  return {
    campaignId: sayi(html.match(/campaignId:\s*(\d+)/)?.[1]),
    platformToplami: sayi(tutarlar?.[2]),
    platformYatirimci: sayi(html.match(/([\d.]+)\s+Yatırımcı Pay Aldı/)?.[1]),
    platformNitelikli: d.nitelikli ?? sayi(t.match(/(\d[\d.]*)\s+Nitelikli Yatırımcı/i)?.[1]),
    hedef: d.hedef ?? sayi(tutarlar?.[1]),
    bitis: d.bitis ?? gun(t.match(/Kampanya Kapanış Tarihi:\s*(\d{1,2}\.\d{1,2}\.\d{4})/)?.[1]),
    onTalep: ot ? { kisi: sayi(ot[1])!, tutar: sayi(ot[2])! } : null,
    bitti: d.bitti,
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

/**
 * Bağlantı yolları: YATIRIMCI_PROXYLER (virgülle ayrılmış proxy adresleri, platformun izniyle; adresler gizlidir, loga
 * yazılmaz) ve en sonda doğrudan bağlantı. Boşsa yalnız doğrudan.
 */
export function baglantiYollari(ortam: string | undefined): Array<string | null> {
  const proxyler = (ortam ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => /^https?:\/\//.test(x));
  return [...proxyler, null];
}

/** Engel ya da geçici hata: başka yoldan yeniden denenir. 404 gibi kalıcı hatalar denenmez. */
export const yenidenDenenir = (durum: number) => durum === 403 || durum === 407 || durum === 408 || durum === 429 || durum >= 500;

const yollar = baglantiYollari(process.env.YATIRIMCI_PROXYLER);
const araclar = new Map<string, unknown>();
let sira = 0;

async function arac(yol: string | null) {
  if (yol === null) return undefined;
  if (!araclar.has(yol)) {
    const { ProxyAgent } = await import('undici');
    araclar.set(yol, new ProxyAgent(yol));
  }
  return araclar.get(yol);
}

/** Sıradaki yoldan ister; engel ya da bağlantı hatasında bir sonraki yola geçer, her yol en çok bir kez denenir. */
async function getir(url: string): Promise<Response> {
  let son = '';
  for (let d = 0; d < yollar.length; d++) {
    const i = (sira + d) % yollar.length;
    const etiket = yollar[i] === null ? 'doğrudan' : `proxy ${i + 1}`;
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (kifobu)' }, signal: AbortSignal.timeout(30_000), ...{ dispatcher: await arac(yollar[i]) } } as RequestInit);
      if (r.ok) {
        sira = i;
        return r;
      }
      son = `${r.status} ${new URL(url).pathname} (${etiket})`;
      if (!yenidenDenenir(r.status)) break;
    } catch (e) {
      son = `${(e as Error).name} ${new URL(url).pathname} (${etiket})`;
    }
    if (yollar.length > 1) console.error(`${son}; sıradaki yol deneniyor`);
    await bekle(2_000);
  }
  throw new Error(son);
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
    platformNitelikli: sayfa.platformNitelikli,
    hedef: sayfa.hedef,
    bitis: sayfa.bitis,
    onTalep: sayfa.onTalep,
  });
}

async function main() {
  const yenile = process.argv.includes('--yenile');
  fs.mkdirSync(DIZIN, { recursive: true });
  const gecmisBas = process.argv[process.argv.indexOf('--gecmis') + 1];
  const kodlar = process.argv.includes('--gecmis')
    ? /^\d{4}-\d{2}-\d{2}$/.test(gecmisBas ?? '')
      ? gecmisKodlari(JSON.parse(fs.readFileSync(GECMIS, 'utf8')).kampanyalar, gecmisBas)
      : []
    : process.argv.includes('--takip')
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
  const kip = process.argv.includes('--takip') || process.argv.includes('--gecmis');
  if ((!kip && kodlar.some((k) => !KOD.test(k))) || (!kip && !kodlar.length) || (process.argv.includes('--gecmis') && !kodlar.length)) {
    console.error('Kullanım: npm run yatirimci -- <KAMPANYA_KODU> [...] [--yenile] | --takip | --gecmis YYYY-AA-GG');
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
