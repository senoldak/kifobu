/**
 * Şirket kimliği: kitle fonlaması alan şirketleri GLEIF'te bulur, kuruluş tarihi, merkez, MERSİS ve LEI'yi
 * src/data/sirket-kimlik.json'a yazar. Eşleşmiş girişimler LEI ile toplu tazelenir; yeniler adla aranır (tekil tam eşleşme).
 * Elle eşleme dosyanın `elle` alanındadır ({ slug: LEI }) ve korunur. Herhangi bir istek kalıcı olarak başarısızsa dosya yazılmaz.
 *
 * Kullanım: node --experimental-strip-types scripts/sirket-kimlik.ts [--kuru]
 */
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { eslestir, kayitOku, type GleifKaydi, type SirketKimligi } from '../src/lib/sirket-kimlik.ts';

export interface KimlikDosyasi {
  guncelleme: string;
  kaynak: string;
  lisans: string;
  girisimler: Record<string, SirketKimligi>;
  eslesmeyen: Array<{ slug: string; sirket: string }>;
  elle: Record<string, string>;
}

type Hent = (url: string, init?: RequestInit) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

const API = 'https://api.gleif.org/api/v1/lei-records';
const ARALIK_MS = 1100; // GLEIF: dakikada 60 istek
const YENIDEN_MS = 15_000;
const DENEME = 4;
const SAYFA = 200;
const ADAY = 50; // ilk kelime genel olabilir (GRİ, NEV): tam ad eşleşmesi için geniş aday listesi
const mkkYazimi = (ad: string) =>
  ad.trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr').replace(/\s+A\.?\s?Ş\.?$/, ' ANONİM ŞİRKETİ');
const BASLIK = { Accept: 'application/vnd.api+json', 'User-Agent': 'kifobu-veri/1.0 (+https://kifobu.com)' };

export async function guncelle({
  girisimler,
  onceki,
  hent = fetch as unknown as Hent,
  bekle = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
  iller = [],
  simdi = new Date(),
}: {
  girisimler: Array<{ slug: string; sirket: string | null }>;
  onceki?: KimlikDosyasi;
  hent?: Hent;
  bekle?: (ms: number) => Promise<void>;
  iller?: string[];
  simdi?: Date;
}): Promise<{ dosya: KimlikDosyasi; gecisler: string[] }> {
  let istekSayisi = 0;
  async function al(url: string): Promise<GleifKaydi[]> {
    let son: unknown;
    for (let i = 0; i < DENEME; i++) {
      if (istekSayisi++ > 0) await bekle(i === 0 ? ARALIK_MS : YENIDEN_MS);
      try {
        const r = await hent(url, { headers: BASLIK, signal: AbortSignal.timeout(30_000) });
        if (!r.ok) throw new Error(`GLEIF HTTP ${r.status}`);
        const j = await r.json();
        if (!Array.isArray(j?.data)) throw new Error('GLEIF: yanıtta data listesi yok');
        return j.data;
      } catch (e) {
        son = e;
      }
    }
    throw new Error(`GLEIF ${DENEME} denemede yanıt vermedi: ${(son as Error)?.message ?? son}`);
  }

  const elle = { ...(onceki?.elle ?? {}) };
  const adayli = girisimler.filter((g): g is { slug: string; sirket: string } => Boolean(g.sirket));
  const bilinenLei = new Map<string, string>(); // slug → LEI
  for (const g of adayli) {
    // Eski eşleşme yalnız kaynak unvan aynıysa korunur: GLEIF'teki ad değişikliği bağı koparmaz, editörün unvan düzeltmesi koparır.
    const eski = onceki?.girisimler[g.slug];
    const lei = elle[g.slug] ?? (eski && eski.kaynakUnvan === g.sirket ? eski.lei : undefined);
    if (lei) bilinenLei.set(g.slug, lei);
  }

  const leiKaydi = new Map<string, GleifKaydi>();
  const leiler = [...new Set(bilinenLei.values())];
  for (let i = 0; i < leiler.length; i += SAYFA) {
    const u = new URL(API);
    u.searchParams.set('filter[lei]', leiler.slice(i, i + SAYFA).join(','));
    u.searchParams.set('page[size]', String(SAYFA));
    for (const r of await al(u.toString())) leiKaydi.set(r.attributes.lei, r);
  }
  // GLEIF'ten LEI silinmez (emekli ve iptal kayıtlar da sorgulanır): eksik kayıt, bozuk ya da yarım yanıt demektir.
  // Devam edilirse eşleşmeler sessizce düşer ve sayfalardan kimlik silinir; dosya yazılmadan durulur.
  const eksik = leiler.filter((l) => !leiKaydi.has(l));
  if (eksik.length) throw new Error(`GLEIF: ${eksik.length} LEI kaydı dönmedi (${eksik.slice(0, 5).join(', ')})`);

  const yeni: Record<string, SirketKimligi> = {};
  const eslesmeyen: KimlikDosyasi['eslesmeyen'] = [];
  for (const g of adayli) {
    let r = leiKaydi.get(bilinenLei.get(g.slug) ?? '') ?? null;
    // 1) Tam unvan, GLEIF'teki MKK yazımıyla (Türkçe büyük harf, "ANONİM ŞİRKETİ"): yaygın ilk kelimede (BİLİŞİM, 142
    //    kayıt) hedef aday listesinin dışına düşebilir. 2) İlk kelime: metin araması İ ile I'yı ayırır, önce Türkçe büyük
    //    harf (NATURİGA), sonra düz büyük harf (AIRCAR). Seçimi her zaman eslestir'in tam ad eşleşmesi yapar.
    if (!r) {
      const u = new URL(API);
      u.searchParams.set('filter[entity.legalName]', mkkYazimi(g.sirket));
      u.searchParams.set('filter[entity.legalAddress.country]', 'TR');
      r = eslestir(g.sirket, await al(u.toString()));
    }
    if (!r) {
      const ilk = g.sirket.trim().split(/\s+/)[0];
      for (const sorgu of new Set([ilk.toLocaleUpperCase('tr'), ilk.toUpperCase()])) {
        const u = new URL(API);
        u.searchParams.set('filter[fulltext]', sorgu);
        u.searchParams.set('filter[entity.legalAddress.country]', 'TR');
        u.searchParams.set('page[size]', String(ADAY));
        r = eslestir(g.sirket, await al(u.toString()));
        if (r) break;
      }
    }
    if (r) yeni[g.slug] = { ...kayitOku(r, iller), kaynakUnvan: g.sirket };
    else eslesmeyen.push({ slug: g.slug, sirket: g.sirket });
  }

  const gecisler = Object.entries(yeni)
    .filter(([slug, k]) => onceki?.girisimler[slug]?.varlik === 'ACTIVE' && k.varlik !== 'ACTIVE')
    .map(([slug, k]) => `${slug}: ACTIVE → ${k.varlik}`);

  const sirali = Object.fromEntries(Object.entries(yeni).sort(([a], [b]) => a.localeCompare(b, 'tr')));
  const icerik = { girisimler: sirali, eslesmeyen, elle };
  const ayni = onceki && JSON.stringify({ girisimler: onceki.girisimler, eslesmeyen: onceki.eslesmeyen, elle: onceki.elle }) === JSON.stringify(icerik);
  return {
    dosya: {
      guncelleme: ayni ? onceki!.guncelleme : simdi.toISOString(),
      kaynak: 'GLEIF (Global Legal Entity Identifier Foundation)',
      lisans: 'CC0 1.0',
      ...icerik,
    },
    gecisler,
  };
}

async function main() {
  const kuru = process.argv.includes('--kuru');
  const kok = fileURLToPath(new URL('../', import.meta.url));
  const yol = `${kok}src/data/sirket-kimlik.json`;
  const { gecmisGirisimler } = await import('../src/lib/kampanya-gecmis.ts');
  const veri = JSON.parse(fs.readFileSync(`${kok}src/data/kampanya-gecmis.json`, 'utf8'));
  const iller = Object.keys(JSON.parse(fs.readFileSync(`${kok}src/data/kfs/iller.json`, 'utf8')).iller);
  const onceki: KimlikDosyasi | undefined = fs.existsSync(yol) ? JSON.parse(fs.readFileSync(yol, 'utf8')) : undefined;

  const girisimler = gecmisGirisimler(veri.kampanyalar).map((g: { slug: string; sirket: string | null }) => ({ slug: g.slug, sirket: g.sirket }));
  const { dosya, gecisler } = await guncelle({ girisimler, onceki, iller });

  const ozet = [
    `GLEIF: ${Object.keys(dosya.girisimler).length} girişim eşleşti, ${dosya.eslesmeyen.length} eşleşmedi.`,
    ...dosya.eslesmeyen.map((e) => `  eşleşmeyen: ${e.slug} (${e.sirket})`),
    ...(gecisler.length ? ['Durum geçişleri (editör kontrolü; haber değil):', ...gecisler.map((g) => `  ${g}`)] : []),
  ].join('\n');
  console.log(ozet);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${ozet}\n\`\`\`\n`);
  if (kuru) return;
  fs.writeFileSync(yol, JSON.stringify(dosya, null, 1) + '\n', 'utf8');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(String(e?.message ?? e));
    process.exit(1);
  });
}
