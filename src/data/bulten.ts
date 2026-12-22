/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-22T15:06:07.584Z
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
  tarih: '22 Aralık 2026',
  sayi: 1596,
  girisimler: [
    {
        "ad": "AIRCAR",
        "platform": "fonbulucu",
        "bugun": 67500,
        "alinan": 15917075,
        "kalan": 4082925,
        "degerleme": 5000000000,
        "yuzde": 79.58,
        "durum": "son 23 gün",
        "url": "https://invest.fonbulucu.com/kampanya/2PJ82S"
    },
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 1327200,
        "kalan": 3672800,
        "degerleme": 50000000,
        "yuzde": 26.54,
        "durum": "son 23 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 2456710,
        "kalan": 9543290,
        "degerleme": 100000000,
        "yuzde": 20.47,
        "durum": "son 44 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 50000,
        "alinan": 523700,
        "kalan": 7476300,
        "degerleme": 200000000,
        "yuzde": 6.54,
        "durum": "son 46 gün",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 453600,
        "kalan": 23546400,
        "degerleme": 174000000,
        "yuzde": 1.89,
        "durum": "son 45 gün",
        "url": "https://kfs.trinkfon.com/projeler/ecohub/kampanya/"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 6500,
        "kalan": 2493500,
        "degerleme": 71389000,
        "yuzde": 0.26,
        "durum": "son 34 gün",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    },
    {
        "ad": "FLEXVISION",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 5000,
        "kalan": 12995000,
        "degerleme": 138000000,
        "yuzde": 0.03,
        "durum": "son 59 gün",
        "url": "https://kfs.trinkfon.com/projeler/flexvision/kampanya/"
    },
    {
        "ad": "RUZBI",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 0,
        "kalan": 28000000,
        "degerleme": 228000000,
        "yuzde": 0,
        "durum": "son 60 gün",
        "url": "https://kfs.trinkfon.com/projeler/ruzbi/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 117500,
    toplam: 20689785,
    liste: [
    {
        "ad": "fonbulucu",
        "toplam": 15917075,
        "girisim": 1,
        "renk": "#e5243e",
        "url": "https://invest.fonbulucu.com"
    },
    {
        "ad": "fonangels",
        "toplam": 3783910,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "fonventure",
        "toplam": 523700,
        "girisim": 1,
        "renk": "#4f46e5",
        "url": "https://fonventure.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 465100,
        "girisim": 4,
        "renk": "#7c3aed",
        "url": "https://kfs.trinkfon.com"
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
    "platform": 18,
    "sirket": 181,
    "yatirimci": 47424,
    "fon": "₺1,62 Milyar",
    "bayat": true
},
};
