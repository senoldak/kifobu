/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-15T15:02:36.458Z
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
  tarih: '15 Aralık 2026',
  sayi: 1589,
  girisimler: [
    {
        "ad": "AIRCAR II - ŞİMDİ DAHA YÜKSEĞE",
        "platform": "fonbulucu",
        "bugun": 0,
        "alinan": 7303023,
        "kalan": 12696977,
        "degerleme": 5000000000,
        "yuzde": 36.51,
        "durum": "Aktif",
        "url": "https://invest.fonbulucu.com/kampanya/2PJ82S"
    },
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 2000,
        "alinan": 1319750,
        "kalan": 3680250,
        "degerleme": 50000000,
        "yuzde": 26.39,
        "durum": "son 30 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "NEUROX",
        "platform": "fonangels",
        "bugun": 3100,
        "alinan": 2403710,
        "kalan": 9596290,
        "degerleme": 100000000,
        "yuzde": 20.03,
        "durum": "son 51 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/neurox?pid=1982"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "bugun": 60000,
        "alinan": 338500,
        "kalan": 7661500,
        "degerleme": 200000000,
        "yuzde": 4.23,
        "durum": "Aktif",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5"
    },
    {
        "ad": "ECOHUB",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 321600,
        "kalan": 23678400,
        "degerleme": 0,
        "yuzde": 1.34,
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
    bugun: 65100,
    toplam: 11693083,
    liste: [
    {
        "ad": "fonbulucu",
        "toplam": 7303023,
        "girisim": 1,
        "renk": "#e5243e",
        "url": "https://invest.fonbulucu.com"
    },
    {
        "ad": "fonangels",
        "toplam": 3723460,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "fonventure",
        "toplam": 338500,
        "girisim": 1,
        "renk": "#4f46e5",
        "url": "https://fonventure.com"
    },
    {
        "ad": "trinkfon",
        "toplam": 328100,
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
        "onTalep": 24402000,
        "renk": "#e5243e"
    }
] as Yakinda[],
  mkk: {
    "platform": 18,
    "sirket": 181,
    "yatirimci": 47423,
    "fon": "₺1,62 Milyar"
},
};
