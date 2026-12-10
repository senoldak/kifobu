// Şirket kimliği: kitle fonlaması alan şirketlerin GLEIF (LEI) kaydından kuruluş tarihi, merkez, MERSİS ve LEI.
// Veri scripts/sirket-kimlik.ts ile haftada bir src/data/sirket-kimlik.json'a yazılır (GLEIF verisi CC0 1.0).
// Yalnız tekil ve tam ad eşleşmesi kabul edilir: yanlış şirketi bir girişime bağlamak, hiç bağlamamaktan kötüdür.

export interface GleifKaydi {
  attributes: {
    lei: string;
    entity: {
      legalName: { name: string };
      registeredAs?: string | null;
      creationDate?: string | null;
      status: string;
      legalAddress?: { city?: string | null };
    };
    registration: { status: string; lastUpdateDate?: string | null };
  };
}

export interface SirketKimligi {
  lei: string;
  unvan: string;
  mersis: string | null;
  kurulus: string | null;
  il: string | null;
  varlik: string;
  kayit: string;
  guncelleme: string | null;
  /** Eşleşmenin yapıldığı kampanya unvanı: değişirse (editör düzeltmesi) LEI bağı bırakılır, adla yeniden eşlenir. */
  kaynakUnvan?: string;
}

// Türkçe harflerin yanında Â, Î, Û (eski yazımlı ve yabancı adlar) da ASCII'ye katlanır; yoksa anahtarda boşluğa dönüşür.
const KATLA: Record<string, string> = { İ: 'I', Ş: 'S', Ğ: 'G', Ü: 'U', Ö: 'O', Ç: 'C', Â: 'A', Î: 'I', Û: 'U' };
const katla = (s: string) => s.toLocaleUpperCase('tr').replace(/[İŞĞÜÖÇÂÎÛ]/g, (h) => KATLA[h]);

/** Karşılaştırma anahtarı: Türkçe büyük harf, ASCII'ye katlanmış; şirket türü kalıpları tek "AS". */
export function unvanAnahtari(ad: string): string {
  return katla(ad)
    .replace(/ANONIM\s+SIRT?KETI/g, ' AS ')
    .replace(/\bA\s*\.\s*S\b\.?/g, ' AS ')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

// GLEIF kuruluş tarihini Türkiye gece yarısının UTC karşılığı olarak verir (2025-05-27T22:00:00Z = 28 Mayıs).
// Çözülemeyen tarih null verir (fırlatmaz): tek bozuk kayıt haftalık çalışmayı durdurmasın.
const turkiyeGunu = (t: string) => {
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? null : new Date(ms + 3 * 3600_000).toISOString().slice(0, 10);
};

const baslikBicimi = (s: string) => s.toLocaleLowerCase('tr').replace(/(^|[\s-])(\p{L})/gu, (_, a, h) => a + h.toLocaleUpperCase('tr'));

/** @param iller il adları (src/data/kfs/iller.json anahtarları); ASCII yazılmış il adını (ESKISEHIR) doğru yazıma çevirir. */
export function kayitOku(r: GleifKaydi, iller: string[] = []): SirketKimligi {
  const e = r.attributes.entity;
  const sehir = e.legalAddress?.city?.trim() || null;
  const il = sehir ? (iller.find((i) => katla(i) === katla(sehir)) ?? sehir) : null;
  return {
    lei: r.attributes.lei,
    unvan: e.legalName.name,
    mersis: e.registeredAs?.trim() || null,
    kurulus: e.creationDate ? turkiyeGunu(e.creationDate) : null,
    il: il ? baslikBicimi(il) : null,
    varlik: e.status,
    kayit: r.attributes.registration.status,
    guncelleme: r.attributes.registration.lastUpdateDate ?? null,
  };
}

/** Tek tam anahtar eşleşmesi; birden çok aday ya da hiç aday yoksa null (ilk aday asla seçilmez). */
export function eslestir(unvan: string, adaylar: GleifKaydi[]): GleifKaydi | null {
  const a = unvanAnahtari(unvan);
  const uyan = adaylar.filter((r) => unvanAnahtari(r.attributes.entity.legalName.name) === a);
  return uyan.length === 1 ? uyan[0] : null;
}

// ── Girişim sayfası ─────────────────────────────────────────────────────
// Yalnız kimlik gösterilir; LAPSED/INACTIVE gibi durumlar gösterilmez: LEI'nin yenilenmemesi şirketin kapandığı
// anlamına gelmez, GLEIF pasif kayıt için neden de vermez.

const gunAyYil = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;

/** @param ilkBaslangic girişimin ilk kampanyasının başlangıç günü: şirket kampanyadan sonra kurulabilir (sonradan). */
export function kunyeKimlik(k: SirketKimligi | undefined, ilkBaslangic?: string | null) {
  if (!k) return null;
  return {
    sonradan: Boolean(k.kurulus && ilkBaslangic && k.kurulus > ilkBaslangic),
    kurulus: k.kurulus ? gunAyYil(k.kurulus) : null,
    merkez: k.il,
    lei: k.lei,
    mersis: k.mersis,
    gleifUrl: `https://search.gleif.org/#/record/${encodeURIComponent(k.lei)}`,
  };
}

/** schema.org Organization alanları (leiCode, legalName, foundingDate, address). */
export function orgLd(k: SirketKimligi | undefined): Record<string, unknown> {
  if (!k) return {};
  return {
    leiCode: k.lei,
    legalName: k.unvan,
    ...(k.kurulus ? { foundingDate: k.kurulus } : {}),
    address: { '@type': 'PostalAddress', ...(k.il ? { addressLocality: k.il } : {}), addressCountry: 'TR' },
  };
}
