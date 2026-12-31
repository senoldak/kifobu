// Rehber yazılarının listesi (dizin, menü ve yazıların ortak bilgisi). Metinler src/pages/rehber/*.astro içinde.
// gozdenGecirme: içeriğin son kontrol edildiği gün; metin değişince güncellenir.
export const REHBERLER = [
  {
    slug: 'kitle-fonlamasi-nedir',
    baslik: 'Kitle Fonlaması Nedir?',
    aciklama: 'Kitle fonlaması nedir, türleri nelerdir, Türkiye’de nasıl düzenlenir? Paya ve borçlanmaya dayalı kitle fonlamasına sade bir giriş.',
    yayin: '2026-10-15',
    gozdenGecirme: '2026-10-18',
  },
  {
    slug: 'kitle-fonlamasina-nasil-yatirim-yapilir',
    baslik: 'Kitle Fonlamasına Nasıl Yatırım Yapılır?',
    aciklama: 'Paya dayalı kitle fonlaması kampanyasına yatırım yapmadan önce bilinmesi gerekenler: platform seçimi, kampanya belgeleri, süreç ve riskler.',
    yayin: '2026-10-15',
    gozdenGecirme: '2026-10-18',
  },
  {
    slug: 'spk-kitle-fonlamasi-mevzuati',
    baslik: 'SPK Kitle Fonlaması Mevzuatı Kılavuzu',
    aciklama: 'Kitle Fonlaması Tebliği (III-35/A.2) neyi düzenler? Platformlar, girişimler ve yatırımcılar için ana başlıklar.',
    yayin: '2026-10-15',
    gozdenGecirme: '2026-10-18',
  },
  {
    slug: 'kitle-fonlamasi-vergi-istisnasi',
    baslik: 'Bireysel Katılım Yatırımcısı (BKY) Vergi İndirimi Hesaplayıcı',
    aciklama: "Lisanslı bireysel katılım yatırımcılarının girişim şirketi paylarında yararlanabildiği gelir vergisi indirimi: %75 ve %100 oranları, 2.500.000 TL yıllık sınır, iki yıl elde tutma şartı, 2026 ve 2027 tarifeleriyle hesaplama.",
    yayin: '2026-11-09',
    gozdenGecirme: '2026-12-31',
  },
] as const;
