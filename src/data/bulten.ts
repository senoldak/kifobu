/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-09T13:01:29.028Z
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
  tarih: '9 Aralık 2026',
  sayi: 1583,
  girisimler: [
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 1307250,
        "kalan": 3692750,
        "degerleme": 50000000,
        "yuzde": 26.14,
        "durum": "son 36 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 116300,
        "alinan": 2019550,
        "kalan": 9980450,
        "degerleme": 100000000,
        "yuzde": 16.82,
        "durum": "son 57 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 5000,
        "kalan": 2495000,
        "degerleme": 71389000,
        "yuzde": 0.2,
        "durum": "son 47 gün",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 30600,
        "kalan": 23969400,
        "degerleme": 0,
        "yuzde": 0.12,
        "durum": "son 58 gün",
        "url": "https://kfs.trinkfon.com/projeler/ecohub/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 116300,
    toplam: 3362400,
    liste: [
    {
        "ad": "fonangels",
        "toplam": 3326800,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 35600,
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
    },
    {
        "ad": "AİRCAR",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/on-talep/aircar-on-talep-topluyor-42",
        "onTalep": 23054982,
        "renk": "#e5243e"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5",
        "hedef": 8000000,
        "degerleme": 200000000,
        "onTalep": 4746500,
        "onTalepKisi": 151,
        "renk": "#4f46e5"
    }
] as Yakinda[],
  mkk: {
    "platform": 18,
    "sirket": 180,
    "yatirimci": 47236,
    "fon": "₺1,62 Milyar"
},
};
