// Bireysel katılım yatırımcısı (BKY) vergi indirimi hesaplama motoru.
// Dayanak (26 Kasım 2026'da kontrol edildi):
//  - GVK Geçici 82. madde: GİB, 2026 Yılı Gelir Vergisi Rehberi, 4.4.6 Bireysel Katılım Yatırımcısı İndirimi
//    (https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/DUYURU_UNIVERSAL_2026_2026_Ucret_Geliri.pdf). İndirim yalnız Hazine
//    ve Maliye Bakanlığı'ndan lisans almış BKY'lere tanınır; paya dayalı kitle fonlaması platformu yatırımı bu madde
//    kapsamında değildir. %75; projesi son beş yılda Sanayi ve Teknoloji Bakanlığı, TÜBİTAK ya da KOSGEB programında
//    desteklenmiş şirketlerde %100. Hisseler en az iki tam yıl elde tutulur. 31/12/2027'ye kadar.
//  - Hazine ve Maliye Bakanlığı, BKS Sistemi Eğitim Sunumu, 11.05.2026: yıllık vergi indirim tutarı 2.500.000 TL'yi
//    aşamaz; şirket başına yatırım 2026 için en az 250.980 TL.
//  - 2026 gelir vergisi tarifesi: 332 Seri No.lu GVK Genel Tebliği (GİB rehberi s. 48).
// 31 Aralık 2026'da eklendi:
//  - 2027 gelir vergisi tarifesi: 337 Seri No.lu GVK Genel Tebliği, md. 3/3 (Resmî Gazete 31.12.2026, 33477 5. mükerrer).
//  - 2027 asgari yatırımı: Bireysel Katılım Sermayesi Hakkında Yönetmelik md. 32 tutarları her yıl yeniden değerleme oranı
//    kadar artırır; 200.000 × 1,2549 × 1,2783 = 320.827,73. Hazine'nin yayımladığı rakam değil, hesap; ilan edilince karşılaştır.

export const YILLIK_AZAMI_TAVAN = 2_500_000; // TL, yıllık indirim tavanı
export const VERGI_YILLARI = [2026, 2027] as const;
export type VergiYili = (typeof VERGI_YILLARI)[number];
export const ASGARI_YATIRIM: Record<VergiYili, number> = { 2026: 250_980, 2027: 320_827.73 }; // TL, girişim şirketi başına
export const ORANLAR = { standart: 0.75, arge: 1.0 } as const;

export type GelirTuru = 'ucretDisi' | 'ucret';
export type OranTuru = keyof typeof ORANLAR;

// [üst sınır, oran]; %27 dilimi ücret gelirlerinde daha yukarı uzar (UCRET_DILIMI).
const TARIFE: Record<VergiYili, Record<GelirTuru, [number, number][]>> = {
  2026: {
    ucretDisi: [
      [190_000, 0.15],
      [400_000, 0.2],
      [1_000_000, 0.27],
      [5_300_000, 0.35],
      [Infinity, 0.4],
    ],
    ucret: [
      [190_000, 0.15],
      [400_000, 0.2],
      [1_500_000, 0.27],
      [5_300_000, 0.35],
      [Infinity, 0.4],
    ],
  },
  2027: {
    ucretDisi: [
      [240_000, 0.15],
      [500_000, 0.2],
      [1_270_000, 0.27],
      [6_700_000, 0.35],
      [Infinity, 0.4],
    ],
    ucret: [
      [240_000, 0.15],
      [500_000, 0.2],
      [1_900_000, 0.27],
      [6_700_000, 0.35],
      [Infinity, 0.4],
    ],
  },
};

/** Ücret gelirinde %27 diliminin üst sınırı. */
export const UCRET_DILIMI: Record<VergiYili, number> = { 2026: TARIFE[2026].ucret[2][0], 2027: TARIFE[2027].ucret[2][0] };

/** Yılın tarifesine göre gelir vergisi (kademeli). */
export function gelirVergisi(matrah: number, yil: VergiYili, tur: GelirTuru = 'ucretDisi'): number {
  let vergi = 0;
  let alt = 0;
  for (const [ust, oran] of TARIFE[yil][tur]) {
    if (matrah <= alt) break;
    vergi += (Math.min(matrah, ust) - alt) * oran;
    alt = ust;
  }
  return Math.round(vergi * 100) / 100;
}

export interface BkyGirdisi {
  yil: VergiYili; // gelirin elde edildiği ve yatırımın yapıldığı yıl
  yatirimTutari: number;
  beyanMatrahi: number; // yıllık beyannamedeki gelir vergisi matrahı (indirimden önce)
  oranTuru: OranTuru;
  gelirTuru?: GelirTuru;
}

export interface BkySonucu {
  uygulananOran: number;
  hamIndirim: number;
  indirim: number; // matrahtan düşülebilen tutar
  tavanaTakildi: boolean; // 2.500.000 TL yıllık tavan
  matrahaTakildi: boolean; // indirim beyan matrahını aşamaz
  asgariAltinda: boolean; // şirket başına asgari yatırımın altında
  vergiOnce: number;
  vergiSonra: number;
  vergiFarki: number;
  efektifOran: number; // vergi farkı / yatırım, yüzde
}

export function bkyIndirimiHesapla(g: BkyGirdisi): BkySonucu {
  const yatirim = Math.max(0, g.yatirimTutari || 0);
  const matrah = Math.max(0, g.beyanMatrahi || 0);
  const tur = g.gelirTuru ?? 'ucretDisi';
  const uygulananOran = ORANLAR[g.oranTuru] ?? ORANLAR.standart;
  const hamIndirim = yatirim * uygulananOran;
  const indirim = Math.min(hamIndirim, YILLIK_AZAMI_TAVAN, matrah);
  const vergiOnce = gelirVergisi(matrah, g.yil, tur);
  const vergiSonra = gelirVergisi(matrah - indirim, g.yil, tur);
  const vergiFarki = Math.round((vergiOnce - vergiSonra) * 100) / 100;
  return {
    uygulananOran,
    hamIndirim,
    indirim,
    tavanaTakildi: hamIndirim > YILLIK_AZAMI_TAVAN && YILLIK_AZAMI_TAVAN <= matrah,
    matrahaTakildi: hamIndirim > matrah && matrah < YILLIK_AZAMI_TAVAN,
    asgariAltinda: yatirim > 0 && yatirim < ASGARI_YATIRIM[g.yil],
    vergiOnce,
    vergiSonra,
    vergiFarki,
    efektifOran: yatirim > 0 ? Math.round((vergiFarki / yatirim) * 10000) / 100 : 0,
  };
}
