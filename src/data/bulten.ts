/**
 * Günlük kitle fonlama bülteni verisi ("Bugün" tablosu).
 * Otomatik Bot tarafından oluşturulmuştur.
 * Son güncelleme: 2026-12-03T15:02:06.798Z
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
  tarih: '3 Aralık 2026',
  sayi: 1577,
  girisimler: [
    {
        "ad": "VISITEXTRA",
        "platform": "fonangels",
        "bugun": 16000,
        "alinan": 1297250,
        "kalan": 3702750,
        "degerleme": 50000000,
        "yuzde": 25.94,
        "durum": "son 42 gün",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/visitextra?pid=1803"
    },
    {
        "ad": "GOVITO",
        "platform": "trinkfon",
        "bugun": 0,
        "alinan": 5000,
        "kalan": 2495000,
        "degerleme": 71389000,
        "yuzde": 0.2,
        "durum": "son 53 gün",
        "url": "https://kfs.trinkfon.com/projeler/govito-guvenilir-vip-transfer/kampanya/"
    },
    {
        "ad": "LOOPYON",
        "platform": "ecofolio",
        "bugun": 0,
        "alinan": 1265600,
        "kalan": 33734400,
        "degerleme": 385000000,
        "yuzde": 3.61,
        "durum": "SONA ERDİ",
        "url": "https://ecofolio.com.tr/kampanyalar/loopyon"
    },
    {
        "ad": "OYLİO",
        "platform": "fonangels",
        "bugun": 0,
        "alinan": 5135900,
        "kalan": null,
        "degerleme": 50000000,
        "yuzde": 102.71,
        "durum": "SONA ERDİ",
        "url": "https://fonangels.com/kampanyalar/projehakkinda/oylio?pid=1778"
    }
] as Girisim[],
  platformlar: {
    bugun: 16000,
    toplam: 7703750,
    liste: [
    {
        "ad": "fonangels",
        "toplam": 6433150,
        "girisim": 2,
        "renk": "#f47b3d",
        "url": "https://fonangels.com"
    },
    {
        "ad": "ecofolio",
        "toplam": 1265600,
        "girisim": 1,
        "renk": "#009bae",
        "url": "https://ecofolio.com.tr"
    },
    {
        "ad": "trinkfon",
        "toplam": 5000,
        "girisim": 1,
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
        "onTalep": 15382497,
        "renk": "#e5243e"
    },
    {
        "ad": "QUAD ROBOTICS",
        "platform": "fonventure",
        "url": "https://fonventure.com/kampanya/9eade97b-9d7a-4962-bf2a-c49f9a312ee5",
        "hedef": 25000000,
        "degerleme": 192307692,
        "onTalep": 4406500,
        "onTalepKisi": 133,
        "renk": "#4f46e5"
    }
] as Yakinda[],
  mkk: {
    "platform": 18,
    "sirket": 180,
    "yatirimci": 47235,
    "fon": "₺1,61 Milyar"
},
};
