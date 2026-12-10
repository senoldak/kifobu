/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-10T15:02:13.615Z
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
  tarih: '10 Aralık 2026',
  sayi: 1584,
  girisimler: [
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 5000,
        "alinan": 1312250,
        "kalan": 3687750,
        "degerleme": 50000000,
        "yuzde": 26.24,
        "durum": "son 35 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 22500,
        "alinan": 2053050,
        "kalan": 9946950,
        "degerleme": 100000000,
        "yuzde": 17.1,
        "durum": "son 56 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 0,
        "alinan": 170000,
        "kalan": 7830000,
        "degerleme": 200000000,
        "yuzde": 2.12,
        "durum": "Aktif",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 313800,
        "kalan": 23686200,
        "degerleme": 0,
        "yuzde": 1.3,
        "durum": "Aktif",
        "url": "https://kfs.trinkfon.com/projeler/ecohub/kampanya/"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 1500,
        "alinan": 6500,
        "kalan": 2493500,
        "degerleme": 71389000,
        "yuzde": 0.26,
        "durum": "Aktif",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    }
] as Girisim[],
  platformlar: {
    bugun: 29000,
    toplam: 3855600,
    liste: [
    {
        "ad": "fonangels",
        "toplam": 3365300,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 320300,
        "girisim": 2,
        "renk": "#7c3aed",
        "url": "https://kfs.trinkfon.com"
    },
    {
        "ad": "fonventure",
        "toplam": 170000,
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
    },
    {
        "ad": "AİRCAR",
        "platform": "fonbulucu",
        "url": "https://invest.fonbulucu.com/on-talep/aircar-on-talep-topluyor-42",
        "onTalep": 24159229,
        "renk": "#e5243e"
    }
] as Yakinda[],
  mkk: {
    "platform": 18,
    "sirket": 180,
    "yatirimci": 47236,
    "fon": "₺1,62 Milyar"
},
};
