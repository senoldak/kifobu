/**
 * Yatırımcı dağılımı toplayıcısı (fonbulucu). Kampanya sayfasından campaignId, alınan yatırım ve yatırımcı sayısını,
 * yatırım ucundan (100'erli) tam listeyi okur; src/data/yatirimci-dagilimi/fonbulucu/<KOD>.json'a isimsiz özet yazar.
 * Yatırımcı adı yalnız bellekte, kurumsal tespiti için bir an yaşar: dosyaya, loga, çıktıya hiçbir biçimde gitmez.
 * Biten kampanyanın özeti dondurulur; --yenile ile yeniden çekilir. Commit ve push yapmaz.
 * Tasarım: docs/superpowers/specs/2026-10-20-yatirimci-dagilimi-design.md.
 *
 * Kullanım: npm run yatirimci -- 2PJ82S [BASKA1 ...] [--yenile]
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
  const kodlar = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!kodlar.length || kodlar.some((k) => !/^[A-Z0-9]{4,10}$/.test(k))) {
    console.error('Kullanım: npm run yatirimci -- <KAMPANYA_KODU> [...] [--yenile]');
    process.exit(2);
  }
  fs.mkdirSync(DIZIN, { recursive: true });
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
      hata++;
      console.error(`${kod}: ${(e as Error).message}`);
    }
  }
  process.exit(hata ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
