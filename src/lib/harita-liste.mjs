// Liste sayfalarından hangileri site haritasına girmez? astro.config.mjs (sitemap filter) kullanır.
//
// 17.12.2026 (sahibinin kararı): dört sitede aynı kural. Liste sayfalarının 2. ve sonraki sayfaları (/yatirimlar/2/,
// /girisimler/3/, /analiz/2/, /gunluk-bulten/2/, /konu/<x>/2/) haritadan çıkar; sayfalar sitede ve okura açık kalır (noindex yok).
// Bölüm ve konu ana sayfaları, girişim profilleri ve günün özeti sayfaları haritada kalır.
// Geri almak için bu fonksiyonu false döndür.

const SAYFALAMA = /^\/([^/]+|konu\/[^/]+)\/\d+\/$/;

/** @param {string} yol URL yolu, ör. "/yatirimlar/2/" */
export const haritadanCikanListe = (yol) => SAYFALAMA.test(yol);
