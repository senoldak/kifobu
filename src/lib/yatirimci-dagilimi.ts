// Yatırımcı dağılımı ("Parayı kim koydu"): bir kampanyanın yatırım listesinden isimsiz özet.
// Tasarım: docs/superpowers/specs/2026-10-20-yatirimci-dagilimi-design.md.
// Birim yatırımdır, kişi değil: platform adları maskeler ("M*** F***") ve baş harf anahtarı kalabalık kampanyada
// farklı kişileri birleştirir (AirCar II: 758 yatırım 304 "kişi"ye indi, platform 730 yatırımcı diyor). Aynı kişinin
// birden çok yatırımı ayrı sayılır; bu yoğunluğu biraz düşük gösterebilir, sayfadaki not bunu söyler.
// Ad bu modüle hiç girmez: toplayıcı kurumsal tespitini bellekte yapar, buraya yalnız tarih, tutar ve bayrak gelir.

export interface Yatirim {
  /** Europe/Istanbul takvim günü, YYYY-AA-GG. */
  gun: string;
  /** Europe/Istanbul saati, 0–23; platform saat vermezse yok. */
  saat?: number;
  /** TL, tam. */
  tutar: number;
  kurumsal: boolean;
}

export interface Dilim {
  alt: number;
  /** null: üst sınırsız. */
  ust: number | null;
  yatirim: number;
  /** Yüzde (0–100). */
  yatirimPay: number;
  tutarPay: number;
}

export interface YatirimciOzeti {
  kampanyaKodu: string;
  platform: string;
  campaignId: number;
  uretildi: string;
  durum: 'suruyor' | 'bitti';
  /** Platformun kampanya sayfasındaki "alınan yatırım" ve "N yatırımcı"; okunamazsa null. */
  platformToplami: number | null;
  platformYatirimci: number | null;
  yatirimSayisi: number;
  toplam: number;
  /** Doluysa bölüm yayımlanmaz. */
  uyari: string | null;
  /** Σ(yatırım payı %)², 0–10.000, tam sayı. */
  hhi: number;
  /** Paylar yüzde (0–100). */
  enBuyukPay: number;
  enBuyukKurumsal: boolean;
  ilk10Pay: number;
  ilk50Pay: number;
  /** Toplamın yarısına (≥ %50) ulaşan en az yatırım sayısı. */
  yarisiniGetiren: number;
  dilimler: Dilim[];
  ortalama: number;
  ortanca: number;
  kurumsalPay: number;
  /** İlk ve son yatırım günü arası, boş günler 0 ile. */
  gunluk: Array<{ tarih: string; tutar: number }>;
  /** Kısa seride (en çok SAATLIK_GUN gün) saatlik tutar, YYYY-AA-GGTSS; boş saatler 0 ile. Uzun seride boş. */
  saatlik: Array<{ saat: string; tutar: number }>;
}

/** Saatlik seri bu kadar güne kadar tutulur; daha uzun kampanyada grafik günlük çizilir. */
export const SAATLIK_GUN = 7;

/** Kurumsal yatırımcı: açık adında fon ya da şirket ibaresi geçen kayıt. */
export const kurumsalMi = (ad: string) => /GSYF|\bFON(U)?\b|\bFonu\b|PORTFÖY|A\.Ş|\bAŞ\b|\bLtd\b/iu.test(ad);

const DILIM_SINIRLARI: Array<[number, number | null]> = [
  [0, 1_000],
  [1_000, 5_000],
  [5_000, 10_000],
  [10_000, 50_000],
  [50_000, 250_000],
  [250_000, null],
];

/** Toplam ile platform toplamı arasında kabul edilen en büyük fark (oran). */
export const FARK_SINIRI = 0.01;

const yuvarla = (n: number) => Math.round(n * 1e6) / 1e6;

function gunEkle(gun: string, n: number): string {
  const t = new Date(`${gun}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

function saatEkle(k: string): string {
  const s = Number(k.slice(11)) + 1;
  return s < 24 ? `${k.slice(0, 11)}${String(s).padStart(2, '0')}` : `${gunEkle(k.slice(0, 10), 1)}T00`;
}

export function ozetle(
  yatirimlar: Yatirim[],
  kimlik: Pick<YatirimciOzeti, 'kampanyaKodu' | 'platform' | 'campaignId' | 'durum' | 'platformToplami' | 'platformYatirimci'>,
  uretildi = new Date().toISOString(),
): YatirimciOzeti {
  const liste = yatirimlar.filter((y) => y.tutar > 0);
  if (!liste.length) throw new Error(`${kimlik.kampanyaKodu}: yatırım yok`);
  const toplam = liste.reduce((s, y) => s + y.tutar, 0);
  const pay = (n: number) => yuvarla((n / toplam) * 100);
  const sirali = [...liste].sort((a, b) => b.tutar - a.tutar);
  const ilk = (k: number) => pay(sirali.slice(0, k).reduce((s, y) => s + y.tutar, 0));

  let birikim = 0;
  let yarisiniGetiren = 0;
  for (const y of sirali) {
    birikim += y.tutar;
    yarisiniGetiren++;
    if (birikim * 2 >= toplam) break;
  }

  const artan = sirali.map((y) => y.tutar).reverse();
  const n = artan.length;
  const ortanca = n % 2 ? artan[(n - 1) / 2] : (artan[n / 2 - 1] + artan[n / 2]) / 2;

  const gunTutar = new Map<string, number>();
  for (const y of liste) gunTutar.set(y.gun, (gunTutar.get(y.gun) ?? 0) + y.tutar);
  const gunler = [...gunTutar.keys()].sort();
  const gunluk: YatirimciOzeti['gunluk'] = [];
  for (let g = gunler[0]; g <= gunler[gunler.length - 1]; g = gunEkle(g, 1)) gunluk.push({ tarih: g, tutar: gunTutar.get(g) ?? 0 });

  const saatTutar = new Map<string, number>();
  for (const y of liste) if (y.saat !== undefined) {
    const k = `${y.gun}T${String(y.saat).padStart(2, '0')}`;
    saatTutar.set(k, (saatTutar.get(k) ?? 0) + y.tutar);
  }
  const saatlik: YatirimciOzeti['saatlik'] = [];
  if (gunluk.length <= SAATLIK_GUN && saatTutar.size) {
    const saatler = [...saatTutar.keys()].sort();
    const son = saatler[saatler.length - 1];
    for (let k = saatler[0]; k <= son; k = saatEkle(k)) saatlik.push({ saat: k, tutar: saatTutar.get(k) ?? 0 });
  }

  let uyari: string | null = null;
  if (kimlik.platformToplami === null) uyari = 'platform toplamı okunamadı';
  else if (Math.abs(toplam - kimlik.platformToplami) > kimlik.platformToplami * FARK_SINIRI)
    uyari = `liste toplamı ${toplam}, platform toplamı ${kimlik.platformToplami}`;

  return {
    ...kimlik,
    uretildi,
    yatirimSayisi: n,
    toplam,
    uyari,
    hhi: Math.round(sirali.reduce((s, y) => s + ((y.tutar / toplam) * 100) ** 2, 0)),
    enBuyukPay: ilk(1),
    enBuyukKurumsal: sirali[0].kurumsal,
    ilk10Pay: ilk(10),
    ilk50Pay: ilk(50),
    yarisiniGetiren,
    dilimler: DILIM_SINIRLARI.map(([alt, ust]) => {
      const d = liste.filter((y) => y.tutar >= alt && (ust === null || y.tutar < ust));
      return { alt, ust, yatirim: d.length, yatirimPay: yuvarla((d.length / n) * 100), tutarPay: pay(d.reduce((s, y) => s + y.tutar, 0)) };
    }),
    ortalama: Math.round(toplam / n),
    ortanca,
    kurumsalPay: pay(liste.filter((y) => y.kurumsal).reduce((s, y) => s + y.tutar, 0)),
    gunluk,
    saatlik,
  };
}

/** HHI eşikleri: ABD Adalet Bakanlığı ve FTC, 2023 birleşme yönergesi. */
export function yogunluk(hhi: number): 'Dağınık' | 'Orta yoğunluk' | 'Yüksek yoğunluk' {
  return hhi < 1_000 ? 'Dağınık' : hhi < 1_800 ? 'Orta yoğunluk' : 'Yüksek yoğunluk';
}

/** Kampanya adresindeki koda (/kampanya/<KOD>) ait yayımlanabilir özet; yoksa ya da uyarılıysa null. */
export function ozetBul(url: string | undefined, ozetler: YatirimciOzeti[]): YatirimciOzeti | null {
  const kod = url?.match(/\/kampanya\/([A-Za-z0-9]+)(?=[/?#]|$)/)?.[1];
  if (!kod) return null;
  return ozetler.find((o) => o.kampanyaKodu === kod && !o.uyari) ?? null;
}
