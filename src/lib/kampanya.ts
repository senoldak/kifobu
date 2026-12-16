// Kampanya veritabanı (/kampanya/ ve /kampanya/<slug>/): günlük bültenin 18:00 kapanış kayıtlarından
// (src/data/arsiv/*.json) her kampanyanın künyesi ve günlük seyri çıkarılır. Rakam uydurulmaz: sayfada yalnız
// kayıtlarda olan değerler gösterilir. Saf TypeScript: birim testiyle sınanır.
import type { ArsivGirisim, ArsivKaydi } from './arsiv/tipler.ts';
import { slugTr } from './konular.ts';
import { urlAnahtari } from './kampanya-takip.ts';

export interface KampanyaGunu {
  tarih: string;
  sayi: number;
  bugun: number | null;
  alinan: number;
  yuzde: number;
  durum: string;
  veriAlinamadi: boolean;
  birikmis: boolean;
}

export interface Kampanya {
  slug: string;
  ad: string;
  /** PLATFORM_AYARLARI anahtarı (platform sayfasının adresi slugTr(platform)). */
  platform: string;
  url?: string;
  hedef: number;
  degerleme: number;
  ilkTarih: string;
  sonTarih: string;
  /** En son kayıttaki değerler. */
  son: ArsivGirisim;
  gunler: KampanyaGunu[];
}

const adAnahtari = (ad: string, platform: string) => `ad:${slugTr(platform)}|${slugTr(ad)}`;
const adresAnahtari = (url: string | undefined) => {
  if (!url) return null;
  try {
    return `url:${urlAnahtari(url)}`;
  } catch {
    return null;
  }
};

/**
 * Kayıtlardan kampanya listesi. Aynı platformda aynı adı ya da aynı kampanya adresini taşıyan kayıtlar tek kampanyadır:
 * ad bir gün yanlış girse de (AIRCAR, 15 Aralık 2026: sayfa başlığı) adres aynıysa, adres değişse de (GOVİTO) ad aynıysa
 * seri bölünmez. Ad ve adres son kayıttan gelir. Aynı adlı iki kampanya farklı platformdaysa adrese platform eklenir.
 */
export function kampanyalar(kayitlar: ArsivKaydi[]): Kampanya[] {
  const sirali = [...kayitlar].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  // Birleşim kümesi: her kayıt ad ve adres anahtarlarını aynı kümeye bağlar.
  const ata = new Map<string, string>();
  const kok = (a: string): string => {
    let k = a;
    while (ata.has(k) && ata.get(k) !== k) k = ata.get(k)!;
    ata.set(a, k);
    return k;
  };
  const bagla = (a: string, b: string) => {
    if (!ata.has(a)) ata.set(a, a);
    if (!ata.has(b)) ata.set(b, b);
    const ka = kok(a), kb = kok(b);
    if (ka !== kb) ata.set(kb, ka);
  };
  for (const k of sirali)
    for (const g of k.girisimler) {
      const a = adAnahtari(g.ad, g.platform);
      bagla(a, adresAnahtari(g.url) ?? a);
    }

  const harita = new Map<string, Kampanya>();
  for (const k of sirali) {
    for (const g of k.girisimler) {
      const a = kok(adAnahtari(g.ad, g.platform));
      let kp = harita.get(a);
      if (!kp) {
        kp = { slug: '', ad: g.ad, platform: g.platform, url: g.url, hedef: g.hedef, degerleme: g.degerleme, ilkTarih: k.tarih, sonTarih: k.tarih, son: g, gunler: [] };
        harita.set(a, kp);
      }
      // Bülten günlük girişi yazmadıysa (kampanya o gün başka adla göründü, seri yeni sanıldı) ve bir önceki bültende
      // geçerli kayıt varsa giriş, notun tanımıyla hesaplanır: toplamın bir önceki 18:00 kaydına göre farkı.
      const once = kp.gunler.at(-1);
      const bugun =
        g.bugun === null && !g.veriAlinamadi && once && once.sayi === k.sayi - 1 && !once.veriAlinamadi ? g.alinan - once.alinan : g.bugun;
      kp.gunler.push({ tarih: k.tarih, sayi: k.sayi, bugun, alinan: g.alinan, yuzde: g.yuzde, durum: g.durum, veriAlinamadi: g.veriAlinamadi, birikmis: g.birikmis });
      kp.ad = g.ad;
      kp.sonTarih = k.tarih;
      kp.son = g;
      kp.hedef = g.hedef;
      kp.degerleme = g.degerleme;
      if (g.url) kp.url = g.url;
    }
  }
  for (const kp of harita.values()) kp.slug = slugTr(kp.ad);
  const liste = [...harita.values()];
  const sayac = new Map<string, number>();
  for (const kp of liste) sayac.set(kp.slug, (sayac.get(kp.slug) ?? 0) + 1);
  for (const kp of liste) if ((sayac.get(kp.slug) ?? 0) > 1) kp.slug = `${kp.slug}-${slugTr(kp.platform)}`;
  // En son görülen önce, sonra ada göre.
  return liste.sort((a, b) => (a.sonTarih < b.sonTarih ? 1 : a.sonTarih > b.sonTarih ? -1 : a.ad.localeCompare(b.ad, 'tr')));
}

/** Kampanyanın son kayıtta hedefe ulaşıp ulaşmadığı (kayıttaki yüzdeye göre). */
export const hedefeUlasti = (kp: Kampanya) => kp.son.yuzde >= 100;

/** Haberin künyesindeki girişim adı bu kampanyayla aynı mı? */
export const girisimEslesir = (kp: Kampanya, girisim?: string) => Boolean(girisim) && slugTr(girisim!) === slugTr(kp.ad);
