/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-24T13:01:40.906Z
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
  tarih: '24 Aralık 2026',
  sayi: 1598,
  girisimler: [
    {
        "ad": "AIRCAR",
        "platform": "fonbulucu",
        "bugun": 41000,
        "alinan": 16085575,
        "kalan": 3914425,
        "degerleme": 5000000000,
        "yuzde": 80.42,
        "durum": "son 21 gün",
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
        "durum": "son 21 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 1440,
        "alinan": 2458150,
        "kalan": 9541850,
        "degerleme": 100000000,
        "yuzde": 20.48,
        "durum": "son 42 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 60000,
        "alinan": 593700,
        "kalan": 7406300,
        "degerleme": 200000000,
        "yuzde": 7.42,
        "durum": "son 44 gün",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 402000,
        "alinan": 855600,
        "kalan": 23144400,
        "degerleme": 174000000,
        "yuzde": 3.56,
        "durum": "son 43 gün",
        "url": "https://kfs.trinkfon.com/projeler/ecohub/kampanya/"
    },
    {
        "ad": "FLEXVISION",
        "platform": "trinkfon",
        "bugun": 40000,
        "alinan": 45000,
        "kalan": 12955000,
        "degerleme": 138000000,
        "yuzde": 0.34,
        "durum": "son 57 gün",
        "url": "https://kfs.trinkfon.com/projeler/flexvision/kampanya/"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 6500,
        "kalan": 2493500,
        "degerleme": 71389000,
        "yuzde": 0.26,
        "durum": "son 32 gün",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    },
    {
        "ad": "RUZBI",
        "platform": "trinkfon",
        "bugun": 9600,
        "alinan": 9600,
        "kalan": 27990400,
        "degerleme": 228000000,
        "yuzde": 0.03,
        "durum": "son 57 gün",
        "url": "https://kfs.trinkfon.com/projeler/ruzbi/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 554040,
    toplam: 21381325,
    liste: [
    {
        "ad": "fonbulucu",
        "toplam": 16085575,
        "girisim": 1,
        "renk": "#e5243e",
        "url": "https://invest.fonbulucu.com"
    },
    {
        "ad": "fonangels",
        "toplam": 3785350,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 916700,
        "girisim": 4,
        "renk": "#7c3aed",
        "url": "https://kfs.trinkfon.com"
    },
    {
        "ad": "fonventure",
        "toplam": 593700,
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
    "fon": "���1,62 Milyar"
},
};
