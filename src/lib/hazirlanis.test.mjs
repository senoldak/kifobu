import test from 'node:test';
import assert from 'node:assert/strict';
import { AJANLAR, DIZI_NOTU, adimlar, derlemeMi, insanOkumadi, olguSatiri, sahipYazisi } from './hazirlanis.mjs';
import { portre } from './portre.mjs';

const bot = { uretim: 'yapay-zeka', category: 'yatirimlar', title: 'Egaranti, Seri A öncesi turda 1,1 milyon dolar yatırım aldı' };

test('bot haberi: yedi adım, hepsi kayıtlı ajan; haber değeri varsa metinde', () => {
  const a = adimlar({ ...bot, haberDegeri: 72 });
  assert.deepEqual(a.map((x) => x.id), ['nil', 'baran', 'ece', 'derya', 'tuna', 'kaan', 'ada']);
  assert.ok(a.every((x) => AJANLAR[x.id]?.yz));
  assert.match(a[1].metin, /100 üzerinden 72/);
  assert.doesNotMatch(adimlar(bot)[1].metin, /\d+ buldu/);
  assert.equal(insanOkumadi(bot), true);
});

test('derleme: altı adım; eski derleme başlıktan tanınır', () => {
  assert.equal(derlemeMi({ uretim: 'yapay-zeka', title: 'Even Healthcare, seri B turunda 50 milyon dolar yatırım aldı · 20 Ekim, açılış' }), true);
  assert.equal(derlemeMi({ ...bot, derleme: true }), true);
  assert.equal(derlemeMi(bot), false);
  assert.equal(adimlar({ ...bot, derleme: true }).length, 6);
});

test('sahibin yazısı: Şenol Dak ve Elif; insan okudu', () => {
  for (const h of [{ author: 'Şenol Dak' }, { yaziTuru: 'analiz', uretim: 'yazi-isleri' }]) {
    assert.equal(sahipYazisi(h), true);
    assert.deepEqual(adimlar(h).map((x) => x.id), ['senol', 'elif']);
    assert.equal(insanOkumadi(h), false);
  }
  assert.deepEqual(olguSatiri({ author: 'Şenol Dak' })[0], { on: 'Yazan ', kalin: 'Şenol Dak' });
});

test('kart çıkmayan yazılar: günlük bülten, zincirin sahibe ait olmayan yazısı, elle girilen', () => {
  assert.equal(adimlar({ uretim: 'yapay-zeka', category: 'gunluk-bulten' }), null);
  assert.equal(adimlar({ uretim: 'yazi-isleri', yaziTuru: 'haber' }), null);
  assert.equal(adimlar({ uretim: 'editor' }), null);
});

test('olguSatiri: haber değeri yoksa boş, varsa tek parça', () => {
  assert.deepEqual(olguSatiri(bot), []);
  assert.deepEqual(olguSatiri({ ...bot, haberDegeri: 61 }), [{ on: 'Haber değeri ', kalin: '61', son: '/100' }]);
});

test('dizi zinciri: sahip kartı değil, zincir adımları döner; hepsi kayıtlı yapay zekâ ajanı ve portresi çizilir; Şenol yazar sayılmaz', () => {
  const dizi = { kimlik: 'a', ad: 'Abc', sira: 1 };
  for (const h of [{ uretim: 'yazi-isleri', dizi }, { yaziTuru: 'analiz', uretim: 'yazi-isleri', dizi }, { author: 'Şenol Dak', uretim: 'yazi-isleri', dizi }]) {
    const a = adimlar(h);
    // Dizi hattının gerçek sırası: araştırma, yazım, doğrulama, grafik, redaksiyon, dil, son okuma, kör değerlendirme, son doğrulama, hukuk, müdür (konu ajanı yok: bölüm sorusu onaylı plandan gelir).
    assert.deepEqual(a.map((x) => x.id), ['mert', 'zeynep', 'emre', 'ipek', 'can', 'gul', 'selin', 'tuna', 'emre', 'burak', 'ceren']);
    assert.match(a.at(-1).metin, /Şenol Dak yazıyı okuyup yayına onayladı.$/);
    assert.doesNotMatch(a.map((x) => x.metin).join(' '), /resmî kaynak|resmî veri|konuyu|bakış açısını seçti/);
    assert.ok(a.every((x) => AJANLAR[x.id]?.yz && portre(AJANLAR[x.id].u, true).length > 0));
    assert.equal(sahipYazisi(h), false);
    assert.equal(insanOkumadi(h), false);
    assert.deepEqual(olguSatiri(h)[0], { on: 'Editör ', kalin: 'Şenol Dak' });
  }
  assert.match(DIZI_NOTU, /^Yazıyı yazı işleri zincirinin yapay zekâ ajanları hazırladı;/);
});

test('dizi alanı olan ama zincir üretimi olmayan yazı bugünkü kartını korur', () => {
  const dizi = { kimlik: 'a', ad: 'Abc', sira: 1 };
  assert.deepEqual(adimlar({ yaziTuru: 'analiz', dizi }).map((x) => x.id), ['senol', 'elif']);
  assert.deepEqual(adimlar({ uretim: 'yapay-zeka', category: 'yatirimlar', dizi }).map((x) => x.id), ['nil', 'baran', 'ece', 'derya', 'tuna', 'kaan', 'ada']);
  assert.equal(adimlar({ uretim: 'editor', dizi }), null);
});
