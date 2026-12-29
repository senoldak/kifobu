/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-29T15:04:19.168Z
 */
export interface Girisim {
  ad: string;
  platform: string;
  bugun: number;
  alinan: number;
  /** Kalan tutar; fonlandıysa null */
  kalan: number | null;
  degerleme: number;
  yuzde: number;
  /** "SONA ERDİ", "son 26 gün", "SON GÜN", "ÖN TALEP" ... */
  durum: string;
  url?: string;
}

export interface Platform {
  ad: string;
  toplam: number;
  girisim: number;
  renk: string;
  url?: string;
}

export interface Yakinda {
  ad: string;
  platform: string;
  url?: string;
  /** Ön talepte rakamı bilinen kampanyalar için (görselde şerit olarak çizilir). */
  hedef?: number;
  degerleme?: number;
  onTalep?: number;
  onTalepKisi?: number;
  /** Platform rengi. */
  renk?: string;
}

export const BULTEN = {
  tarih: '29 Aralık 2026',
  sayi: 1603,
  girisimler: [
    {
        "ad": "AIRCAR",
        "platform": "fonbulucu",
        "bugun": 890649,
        "alinan": 18236279,
        "kalan": 1763721,
        "degerleme": 5000000000,
        "yuzde": 91.18,
        "durum": "son 16 gün",
        "url": "https://invest.fonbulucu.com/kampanya/2PJ82S"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 1000000,
        "alinan": 3460150,
        "kalan": 8539850,
        "degerleme": 100000000,
        "yuzde": 28.83,
        "durum": "son 37 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 1329200,
        "kalan": 3670800,
        "degerleme": 50000000,
        "yuzde": 26.58,
        "durum": "son 16 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 1645800,
        "alinan": 2771400,
        "kalan": 21228600,
        "degerleme": 174000000,
        "yuzde": 11.54,
        "durum": "son 38 gün",
        "url": "https://kfs.trinkfon.com/projeler/ecohub/kampanya/"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 4000,
        "alinan": 739700,
        "kalan": 7260300,
        "degerleme": 200000000,
        "yuzde": 9.24,
        "durum": "son 39 gün",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "FLEXVISION",
        "platform": "trinkfon",
        "bugun": 160000,
        "alinan": 205000,
        "kalan": 12795000,
        "degerleme": 138000000,
        "yuzde": 1.57,
        "durum": "son 52 gün",
        "url": "https://kfs.trinkfon.com/projeler/flexvision/kampanya/"
    },
    {
        "ad": "RUZBI",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 218400,
        "kalan": 27781600,
        "degerleme": 228000000,
        "yuzde": 0.78,
        "durum": "son 52 gün",
        "url": "https://kfs.trinkfon.com/projeler/ruzbi/kampanya/"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 6500,
        "kalan": 2493500,
        "degerleme": 71389000,
        "yuzde": 0.26,
        "durum": "son 27 gün",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 3700449,
    toplam: 26966629,
    liste: [
    {
        "ad": "fonbulucu",
        "toplam": 18236279,
        "girisim": 1,
        "renk": "#e5243e",
        "url": "https://invest.fonbulucu.com"
    },
    {
        "ad": "fonangels",
        "toplam": 4789350,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 3201300,
        "girisim": 4,
        "renk": "#7c3aed",
        "url": "https://kfs.trinkfon.com"
    },
    {
        "ad": "fonventure",
        "toplam": 739700,
        "girisim": 1,
        "renk": "#4f46e5",
        "url": "https://fonventure.com"
    }
] as Platform[],
  },
  yakinda: [
    {
        "ad": "TWINUP",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/#yakinda-dijital-ikiz-platformu",
        "renk": "#e5243e"
    },
    {
        "ad": "DEXCOOK",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/#yakinda-akilli-yuzeyler",
        "renk": "#e5243e"
    },
    {
        "ad": "MEDICALTEX",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/#yakinda-giyilebilir-saglik",
        "renk": "#e5243e"
    },
    {
        "ad": "AGROBRAIN",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/#yakinda-yeni-nesil-tarim",
        "renk": "#e5243e"
    }
] as Yakinda[],
  mkk: {
    "platform": 17,
    "sirket": 181,
    "yatirimci": 47425,
    "fon": "₺1,62 Milyar"
},
};
