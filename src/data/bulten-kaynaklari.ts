import type { ElListesi } from '../lib/kampanya-takip.ts';

/**
 * Günlük bülten ve canlı takip için kampanya ve platform kaynakları.
 * Kampanya listesi artık keşif dosyasından (kampanya-takip.json) gelir; elle müdahale EL_LISTESI ile yapılır.
 */

export interface KampanyaKaynagi {
  ad: string;
  /** Platform anahtarı (PLATFORM_AYARLARI): fonangels, trinkfon, ecofolio, fonventure, startupburada, birikimfon, fongogo, fonbulucu, ardventure ... */
  platform: string;
  url: string;
  /** Kampanya hedeflenen fon tutarı (TL) */
  hedefFon: number;
  /** Şirket değerlemesi (TL) */
  degerleme: number;
  /** Zorunlu durum override (örn. 'SONA ERDİ', 'İPTAL EDİLDİ', 'GERİ ÇEKİLDİ' ise siteden çekilse bile durum sabitlenir) */
  sabitDurum?: string;
  /** Eğer fonlama bittiyse true */
  tamamlandi?: boolean;
  /** Takip dosyasında en son okunan toplanan tutar; sayfa okunamayınca referansın da yoksa yedek olarak kullanılır. */
  sonToplanan?: number;
  /** Takip dosyasındaki bitiş tarihi ("YYYY-MM-DD"); sayfa kalan günü vermezse bülten kalan günü bundan sayar. */
  bitis?: string;
}

export interface PlatformAyar {
  ad: string;
  renk: string;
  url?: string;
}

export const PLATFORM_AYARLARI: Record<string, PlatformAyar> = {
  fonangels: { ad: 'fonangels', renk: '#f47b3d', url: 'https://fonangels.com' },
  trinkfon: { ad: 'trinkfon', renk: '#7c3aed', url: 'https://kfs.trinkfon.com' },
  ecofolio: { ad: 'ecofolio', renk: '#009bae', url: 'https://ecofolio.com.tr' },
  fonventure: { ad: 'fonventure', renk: '#4f46e5', url: 'https://fonventure.com' },
  ardventure: { ad: 'ardventure', renk: '#e07a5f', url: 'https://kf.ardventure.com.tr' },
  // Renkler platformun kendi sitesinin stilinden: startupburada .btn-default.primary (--Blue), birikimfon başlık düğmesi
  // (.header-style-two .btn-style-two), fongogo --ocean değişkeni.
  startupburada: { ad: 'startupburada', renk: '#2f41d1', url: 'https://www.startupburada.com' },
  birikimfon: { ad: 'birikimfon', renk: '#499bd4', url: 'https://birikimfon.com' },
  fongogo: { ad: 'fongogo', renk: '#052d43', url: 'https://yatirim.fongogo.com' },
  // fonbulucu rengi: sitenin home_v2.css dosyasındaki --hv2-primary (rgb(229, 36, 62)); pay platformudur, borç platformu ayrı adrestedir.
  fonbulucu: { ad: 'fonbulucu', renk: '#e5243e', url: 'https://invest.fonbulucu.com' },
};

/** Otomatik keşfe elle müdahale: ekle (listede görünmeyenler), çıkar (URL), düzelt (URL -> alan değişiklikleri). */
export const EL_LISTESI: ElListesi = {
  // Biten kampanyalar buraya yazılmaz: arşivden bitişten sonra 7 gün kendiliğinden gelir (SONA_EREN_GUN).
  ekle: [],
  // Platformda yıllar önce kalmış ön talep kartları: bültene alınmaz.
  cikar: [
    'https://yatirim.fongogo.com/ProjectDetail/PreliminaryInformation?URLKey=esebze-2',
    'https://yatirim.fongogo.com/ProjectDetail/PreliminaryInformation?URLKey=BioCoderTeknoloji',
    // fonbulucu "Şimdi Daha Yükseğe!" yakında kartı AIRCAR'ın; AIRCAR "Ön Yatırım Talebi" bölümünden şerit olarak geliyor
    // (2 Aralık, sahibinin bildirimi). Aynı girişim iki kez çizilmesin.
    'https://invest.fonbulucu.com/#yakinda-simdi-daha-yuksege',
    // AIRCAR ön talebi 15 Aralık'ta canlı kampanyaya (kampanya/2PJ82S) döndü; ön talep kartı ikinci kez çizilmesin.
    'https://invest.fonbulucu.com/on-talep/aircar-on-talep-topluyor-42',
  ],
  // fonbulucu "yakında" kartlarında girişim adı yalnız logoda; kart başlığı kategori (18 Kasım, sahibinin ekran görüntüsünden).
  duzelt: {
    'https://invest.fonbulucu.com/#yakinda-dijital-ikiz-platformu': { ad: 'TWINUP' },
    'https://invest.fonbulucu.com/#yakinda-akilli-yuzeyler': { ad: 'DEXCOOK' },
    'https://invest.fonbulucu.com/#yakinda-giyilebilir-saglik': { ad: 'MEDICALTEX' },
    'https://invest.fonbulucu.com/#yakinda-yeni-nesil-tarim': { ad: 'AGROBRAIN' }, // 2 Aralık, sahibinin bildirimi
    // Sayfa başlığı "AIRCAR II - ŞİMDİ DAHA YÜKSEĞE"; slogan girişim adı değil (15 Aralık, sahibinin bildirimi).
    'https://invest.fonbulucu.com/kampanya/2PJ82S': { ad: 'AIRCAR' },
    // trinkfon: değerleme açık sayfalarda yok; arz oranı yalnız giriş isteyen "Pay Satış" sekmesinde (23 Aralık'ta okundu).
    // ECOHUB: (250.000 mevcut + 40.000 yeni pay) × 600 TL; arz %13,79 ile tutuyor.
    'https://kfs.trinkfon.com/projeler/ecohub/kampanya/': { degerleme: 174_000_000 },
    // FLEXVISION: 13 mn hedef ÷ %9,42 arz ≈ 138 mn (yuvarlak; bilgi formu bağlantısı sayfada boş).
    'https://kfs.trinkfon.com/projeler/flexvision/kampanya/': { degerleme: 138_000_000 },
  },
};
