/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-16T11:01:22.966Z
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
  tarih: '16 Aralık 2026',
  sayi: 1590,
  girisimler: [
    {
        "ad": "AIRCAR",
        "platform": "fonbulucu",
        "bugun": 0,
        "alinan": 9436106,
        "kalan": 10563894,
        "degerleme": 5000000000,
        "yuzde": 47.18,
        "durum": "Aktif",
        "url": "https://invest.fonbulucu.com/kampanya/2PJ82S"
    },
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 1319750,
        "kalan": 3680250,
        "degerleme": 50000000,
        "yuzde": 26.39,
        "durum": "son 29 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 6000,
        "alinan": 2409710,
        "kalan": 9590290,
        "degerleme": 100000000,
        "yuzde": 20.08,
        "durum": "son 50 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 15000,
        "alinan": 353500,
        "kalan": 7646500,
        "degerleme": 200000000,
        "yuzde": 4.41,
        "durum": "Aktif",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 6000,
        "alinan": 327600,
        "kalan": 23672400,
        "degerleme": 0,
        "yuzde": 1.36,
        "durum": "Aktif",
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
        "durum": "Aktif",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 27000,
    toplam: 13853166,
    liste: [
    {
        "ad": "fonbulucu",
        "toplam": 9436106,
        "girisim": 1,
        "renk": "#e5243e",
        "url": "https://invest.fonbulucu.com"
    },
    {
        "ad": "fonangels",
        "toplam": 3729460,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "fonventure",
        "toplam": 353500,
        "girisim": 1,
        "renk": "#4f46e5",
        "url": "https://fonventure.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 334100,
        "girisim": 2,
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
    "yatirimci": 47423,
    "fon": "₺1,62 Milyar",
    "bayat": true
},
};
