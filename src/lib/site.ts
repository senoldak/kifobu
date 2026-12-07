import { yuzdeKesik } from './kimlik.ts';
import { aciklayiciMi, analizMi, diziZinciriMi, type YaziTuru } from './yazi-turu.ts';
export const SITE = {
  name: 'kifobu',
  tagline: 'Ulaşılabilir ve anlaşılır veri',
  description: "Dünyadan ve Türkiye'den girişimler, girişim yatırımları ve kitle fonlaması: haberler ve günlük bülten.",
  locale: 'tr-TR',
  // 1. bültenin yayımlandığı gün (YYYY-AA-GG). Üst banttaki "Bülten 1.523" sayacı buradan hesaplanır
  // (10 Ekim 2026 = 1.523. bülten). Her gün bir bülten varsayılır.
  kurulus: '2022-08-10',
  // Boş bırakılan hesaplar sitede gösterilmez.
  social: {
    x: 'https://x.com/kifobu',
    instagram: 'https://www.instagram.com/kifobu/',
    linkedin: 'https://www.linkedin.com/company/kifobu',
    youtube: 'https://www.youtube.com/@kifobu',
    telegram: 'https://t.me/kifobu',
    facebook: 'https://www.facebook.com/kifobucom',
  },
};

// Analiz ve köşe yazılarının görünen yazarı (rutin haberlerde site adı gösterilir).
// (Yapay zekâ notu ve standart sayımları ham author alanını okumaya devam eder; bkz. yapay-zeka-notu.ts.)
export const YAZAR = {
  ad: 'Şenol Dak',
  unvan: 'Gazeteci',
  slug: 'senol-dak',
  yol: '/yazar/senol-dak/',
  epost: 'contact@kifobu.com',
  // Künye (sahibinin verdiği metin; dört sitede aynı kişi, aynı dört yayın). İlk paragraf kısa tutulur: açıklama olarak da kullanılır.
  kunye: [
    'Şenol Dak gazeteci ve yayıncıdır. kifobu, finfolis, jenDume ve tidsrøst haber sitelerini kurdu ve dördünün de yayın yönetmenidir. Gazetecilik çalışmaları 2022’de kifobu’nun ilk bülteniyle başladı.',
    'Girişimcilik ve kitle fonlaması, finans piyasaları ve ekonomi, yapay zekâ, bilim ve teknoloji ile Norveç ve dünyadan güncel konular üzerine yazıyor. Çalışmaları haberlerden, analizlerden ve bir gelişmenin arka planını ve sonuçlarını anlatan açıklayıcı yazılardan oluşuyor. Kaynağa dayalı araştırmaya, veri analizine ve karmaşık konuları anlaşılır kılmaya önem veriyor.',
    'Gazeteciliğin yanında Türkçe ve yapay zekâ öğretmenliği yapıyor, yazılım sektöründe üretken yapay zekâ sistemleri üzerinde çalışıyor. Bu teknik birikimi veri araştırmasında ve dijital gazetecilikte de kullanıyor.',
    'Üretken yapay zekânın gazetecilikte nasıl kullanılabileceği ve teknolojinin haber araştırmasını, üretimini ve yayıncılığı nasıl değiştirdiği özellikle ilgisini çekiyor. Dört sitede de yapay zekâyla çalışan bir haber üretimi kurdu; hangi haberlerin otomatik yayımlanacağına ve yayından önce hangi denetimlerden geçeceğine kendisi karar veriyor.',
  ],
} as const;

/**
 * Görünen yazar kişi mi (Şenol Dak) yoksa yayıncı kuruluş mu? Sahibinin kararı (24 Ekim 2026): analiz, açıklayıcı/referans
 * yazıları ve köşe yazıları (author: Şenol Dak) kişi imzasıyla çıkar; bot haberleri, bültenler ve derlemeler site adıyla.
 * İstisna: yaziTuru "analiz" olan yazı, üretimi ne olursa olsun kişi imzalıdır. Yazı türü analiz olmayıp yalnızca botun
 * "analiz" kategorisine yazdığı derlemeler (uretim: yapay-zeka) özel yazı değildir; site adıyla kalır.
 * İstisna 2: zincirin rapor dizisi bölümünde (diziZinciriMi) Şenol Dak yazar değil, yalnız editördür; yazar kuruluştur.
 */
export function kisiYazariMi(veri: { yaziTuru?: YaziTuru; category?: string; author?: string; uretim?: string; dizi?: unknown } | null | undefined): boolean {
  if (!veri) return false;
  if (diziZinciriMi(veri)) return false;
  if (aciklayiciMi(veri)) return true;
  if (analizMi(veri)) return true;
  if (veri.author === YAZAR.ad) return true;
  return veri.category === 'analiz' && veri.uretim !== 'yapay-zeka';
}

/** Yazar adı: kişi imzalı yazıda Şenol Dak, diğerlerinde site adı. */
export const gorunenYazarAdi = (veri: Parameters<typeof kisiYazariMi>[0]) => (kisiYazariMi(veri) ? YAZAR.ad : SITE.name);

/** Yazarlık: 'kisi' (Şenol Dak yazar), 'dizi' (zincirin dizi bölümü: yazar kuruluş, Şenol Dak yalnız editör), 'kurulus'. */
export function yazarTuru(veri: Parameters<typeof kisiYazariMi>[0]): 'kisi' | 'dizi' | 'kurulus' {
  if (diziZinciriMi(veri)) return 'dizi';
  return kisiYazariMi(veri) ? 'kisi' : 'kurulus';
}

/** Yazar sayfasının mutlak adresi ve JSON-LD kimliği. */
export const yazarUrl = (site: URL | string) => new URL(YAZAR.yol, site).href;
export const yazarId = (site: URL | string) => `${yazarUrl(site)}#person`;

/** JSON-LD'de yazar düğümü (Person); yayıncı Organization düğümüne bağlanır. */
export function yazarLd(site: URL | string) {
  const siteUrl = new URL('/', site).href;
  return {
    '@type': 'Person',
    '@id': yazarId(site),
    name: YAZAR.ad,
    jobTitle: YAZAR.unvan,
    url: yazarUrl(site),
    worksFor: { '@id': `${siteUrl}#organization` },
  };
}

// emekli: kifobu'nun konusu dışında kalan eski genel haber bölümleri (2026-10-15). Bot bunlara yazmaz, menüde ve
// anasayfada görünmezler; eski haberlerin adresleri bozulmasın diye sayfaları ve şemadaki değerleri durur.
export const CATEGORIES = [
  { slug: 'gunluk-bulten', name: 'Günlük Bülten' },
  { slug: 'kampanyalar', name: 'Kampanyalar', veri: '/kampanya/' },
  { slug: 'platformlar', name: 'Platformlar', veri: '/platform/' },
  { slug: 'yatirimlar', name: 'Yatırımlar' },
  { slug: 'girisimler', name: 'Girişimler' },
  { slug: 'mevzuat', name: 'Mevzuat' },
  { slug: 'analiz', name: 'Analiz' },
  { slug: 'gundem', name: 'Gündem', emekli: true },
  { slug: 'yapay-zeka', name: 'Yapay Zekâ', emekli: true },
  { slug: 'donanim', name: 'Donanım', emekli: true },
  { slug: 'dunya', name: 'Dünya', emekli: true },
] as const;

/** Menüde ve anasayfada gösterilen (emekli olmayan) bölümler. */
export const ACIK_KATEGORILER = CATEGORIES.filter((c) => !('emekli' in c && c.emekli));

/** Menüdeki adres: veri sayfası olan bölümler (kampanya ve platform dizinleri) oraya gider; haberleri dizinden ve
 * bölüm sayfasından okunur. */
export const menuAdresi = (c: (typeof CATEGORIES)[number]) => ('veri' in c ? c.veri : `/${c.slug}/`);

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export function categoryName(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

// Kampanya durumu: tahtada renk değil tebeşir işaretiyle gösterilir.
export const DURUMLAR = {
  yeni: 'Yeni açıldı',
  suruyor: 'Sürüyor',
  basarili: 'Hedefe ulaştı',
  basarisiz: 'Hedefe ulaşamadan kapandı',
} as const;

export type Durum = keyof typeof DURUMLAR;

export const RISK_NOTU =
  'kifobu kampanya verilerini bilgi amacıyla yayımlar; yatırım tavsiyesi değildir. Kitle fonlaması yatırımları sermaye kaybı riski taşır.';

// Girişim sermayesi (VC turu) haberlerinde kitle fonlaması riski anlatılmaz; yalnız RISK_NOTU'nun ilk cümlesi gösterilir.
export const GENEL_NOT = 'kifobu haberleri bilgi amacıyla yayımlar; yatırım tavsiyesi değildir.';

/** Künyeli haberin kitle fonlaması haberi olup olmadığı: platform alanı dolu ya da kampanyalar bölümü. */
export function kitleFonlamasiMi(d: { platform?: string; category?: string }): boolean {
  return Boolean(d.platform?.trim()) || d.category === 'kampanyalar';
}

/** Haber künyesinin altındaki uyarı: kitle fonlaması haberinde RISK_NOTU, diğerinde (VC turu) GENEL_NOT. */
export function kunyeNotu(d: { platform?: string; category?: string }): string {
  return kitleFonlamasiMi(d) ? RISK_NOTU : GENEL_NOT;
}

export function formatDate(date: Date, withTime = false) {
  return date.toLocaleString(SITE.locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Europe/Istanbul',
  });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString(SITE.locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
}

export function formatNumber(n: number) {
  return n.toLocaleString(SITE.locale, { maximumFractionDigits: 0 });
}

// Para birimleri: kitle fonlama kampanyaları çoğunlukla lira, girişim yatırımları çoğunlukla dolar.
export const PARA_BIRIMLERI = {
  TRY: { simge: '₺', ad: 'lira' },
  USD: { simge: '$', ad: 'dolar' },
  EUR: { simge: '€', ad: 'avro' },
  GBP: { simge: '£', ad: 'sterlin' },
} as const;

export type ParaBirimi = keyof typeof PARA_BIRIMLERI;

/** Yatırımcı listesinin ilki (öncü yatırımcı); tahtada ve kapakta yer dar. */
export const ilkYatirimci = (s?: string) => s?.split(/,|;| ve /)[0]?.trim() || undefined;

export const paraSimgesi = (pb: string = 'TRY') => PARA_BIRIMLERI[pb as ParaBirimi]?.simge ?? pb;

export function formatMoney(n: number, pb: string = 'TRY') {
  return `${paraSimgesi(pb)}${formatNumber(n)}`;
}

/** Kısa tutar: 6,25 milyon lira / 850 bin dolar */
export function formatMoneyShort(n: number, pb: string = 'TRY') {
  const ad = PARA_BIRIMLERI[pb as ParaBirimi]?.ad ?? pb;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString(SITE.locale, { maximumFractionDigits: 2 })} milyar ${ad}`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString(SITE.locale, { maximumFractionDigits: 2 })} milyon ${ad}`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString(SITE.locale, { maximumFractionDigits: 0 })} bin ${ad}`;
  return formatMoney(n, pb);
}


/** Hedefe oran, BRAND.md §9 yazımıyla ("%71,02"; iki ondalık, kesilerek). */
export function percentOf(toplanan?: number, hedef?: number) {
  if (!toplanan || !hedef) return undefined;
  return yuzdeKesik((toplanan / hedef) * 100);
}

/** Kuruluştan bugüne kaçıncı gün (kuruluş günü 1. gün). */
export function dayNumber(now = new Date()) {
  if (!SITE.kurulus) return undefined;
  const start = Date.parse(`${SITE.kurulus}T00:00:00+03:00`);
  if (Number.isNaN(start)) return undefined;
  return Math.floor((now.valueOf() - start) / 86_400_000) + 1;
}
