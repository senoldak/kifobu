import test from 'node:test';
import assert from 'node:assert/strict';
import { yapayZekaNotu, hataBildirMailto, BOT_NOTU, SAHIP_NOTU, ZINCIR_NOTU, NASIL_SATIRLAR, YONTEM_SATIRI, ILKE_SATIRI, DIZI_NOTU, imzaSatiri } from './yapay-zeka-notu.ts';

const URL_ = 'https://kifobu.com/haber/ornek/';

test('bot haberi otomatik yazı notunu alır, sahip notunu almaz', () => {
  const n = yapayZekaNotu({ uretim: 'yapay-zeka', author: 'kifobu', yaziTuru: 'haber' }, 'Örnek haber', URL_);
  assert.equal(n?.tur, 'bot');
  assert.equal(n?.metin, BOT_NOTU);
  assert.equal(n?.baglantiMetni, 'Hata bildir →');
});

test('sahibin adıyla ya da yazı türü dolu yazı araç kullanımı notunu alır', () => {
  assert.equal(yapayZekaNotu({ uretim: 'editor', author: 'Şenol Dak' }, 'x', URL_)?.metin, SAHIP_NOTU);
  assert.equal(yapayZekaNotu({ uretim: 'yapay-zeka', yaziTuru: 'aciklayici' }, 'x', URL_)?.tur, 'sahip');
});

test('bot değil, sahip değil: not yok', () => {
  assert.equal(yapayZekaNotu({ uretim: 'editor', author: 'kifobu', yaziTuru: 'haber' }, 'x', URL_), null);
});

test('mailto: konu ve gövde kodlanır, gövde tam adres', () => {
  const m = hataBildirMailto('Örnek & haber', URL_);
  assert.ok(m.startsWith('mailto:contact@kifobu.com?subject='));
  assert.ok(m.includes(encodeURIComponent('Hata bildirimi: Örnek & haber')));
  assert.ok(m.endsWith(`body=${encodeURIComponent(URL_)}`));
});

test('"Sorumlu" kelimesi notlarda yok', () => {
  assert.doesNotMatch(`${BOT_NOTU}${SAHIP_NOTU}`, /sorumlu/i);
});

test('yazı işleri zinciri (uretim yazi-isleri): sahibin olmayan yazı zincir notu alır; bağlantı aynı', () => {
  const metin =
    'Bu yazı yapay zekâ araçlarıyla yazıldı. Rakamlar ve alıntılar resmî kaynaklarla karşılaştırıldı; yazı yayından önce editör tarafından okunup onaylandı.';
  assert.equal(ZINCIR_NOTU, metin);
  const n = yapayZekaNotu({ uretim: 'yazi-isleri', yaziTuru: 'haber' }, 'Örnek & yazı', URL_);
  assert.equal(n?.tur, 'zincir');
  assert.equal(n?.metin, metin);
  assert.equal(n?.satirlar, undefined);
  assert.equal(n?.mailto, hataBildirMailto('Örnek & yazı', URL_));
  assert.doesNotMatch(ZINCIR_NOTU, /sorumlu/i);
});

test('sahibin yazısı zincirden gelse de "Bu yazı nasıl hazırlandı" satırlarını alır; çeviri ve "sorumlu" yok', () => {
  for (const veri of [{ uretim: 'yazi-isleri', yaziTuru: 'aciklayici' }, { uretim: 'yazi-isleri', yaziTuru: 'referans', author: 'Şenol Dak' }]) {
    const n = yapayZekaNotu(veri, 'x', URL_);
    assert.equal(n?.tur, 'sahip');
    assert.equal(n?.metin, SAHIP_NOTU);
    assert.deepEqual(n?.satirlar?.map((s) => s.etiket), ['Yazar', 'Dil ve yapay zekâ', 'Rakamlar ve kaynaklar', 'İlkeler']);
  }
  for (const t of [...NASIL_SATIRLAR, YONTEM_SATIRI, ILKE_SATIRI].map((s) => s.metin).concat(SAHIP_NOTU)) {
    assert.doesNotMatch(t, /sorumlu|çevir/i);
  }
});

test('analiz: sahibin yazısı, yöntem satırı İlkeler satırından önce', () => {
  const n = yapayZekaNotu({ uretim: 'yazi-isleri', yaziTuru: 'analiz' }, 'x', URL_);
  assert.equal(n?.tur, 'sahip');
  assert.deepEqual(n?.satirlar?.map((s) => s.etiket), ['Yazar', 'Dil ve yapay zekâ', 'Rakamlar ve kaynaklar', 'Yöntem', 'İlkeler']);
});

const DIZI = { kimlik: 'isin-gelecegi', ad: 'İşlerin Geleceği', sira: 1, toplam: 10 };

test('dizi zinciri (dizi + uretim yazi-isleri): onaylı dizi kartı metni, satır yok; analiz ya da Şenol Dak yazarı olsa da', () => {
  for (const veri of [{ uretim: 'yazi-isleri', dizi: DIZI }, { yaziTuru: 'analiz', uretim: 'yazi-isleri', dizi: DIZI }, { author: 'Şenol Dak', uretim: 'yazi-isleri', dizi: DIZI }]) {
    const n = yapayZekaNotu(veri, 'x', URL_);
    assert.equal(n?.tur, 'zincir');
    assert.equal(n?.metin, DIZI_NOTU);
    assert.equal(n?.satirlar, undefined);
    assert.equal(imzaSatiri(veri), 'Editör: Şenol Dak');
  }
  assert.equal(DIZI_NOTU, 'Yazıyı yazı işleri zincirinin yapay zekâ ajanları hazırladı; rakamlar rapordaki sayfalarına karşı denetlendi; Şenol Dak okuyup yayına onayladı.');
});

test('dizi alanı olan ama zincir üretimi olmayan yazı bugünkü kartını korur', () => {
  assert.equal(yapayZekaNotu({ yaziTuru: 'analiz', dizi: DIZI }, 'x', URL_)?.metin, SAHIP_NOTU);
  assert.equal(yapayZekaNotu({ author: 'Şenol Dak', uretim: 'editor', dizi: DIZI }, 'x', URL_)?.metin, SAHIP_NOTU);
  assert.equal(yapayZekaNotu({ uretim: 'yapay-zeka', dizi: DIZI }, 'x', URL_)?.metin, BOT_NOTU);
  assert.equal(yapayZekaNotu({ uretim: 'yazi-isleri' }, 'x', URL_)?.metin, ZINCIR_NOTU);
  assert.equal(imzaSatiri({ yaziTuru: 'analiz', dizi: DIZI }), null);
  assert.equal(imzaSatiri({}), null);
});
