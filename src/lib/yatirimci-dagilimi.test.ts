import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hedefYolu, KARSILASTIRMA_ESIGI, kurumsalMi, ozetBul, ozetle, platformKarsilastirma, yogunluk, type Yatirim } from './yatirimci-dagilimi.ts';

// Uydurma kayıtlar: gerçek ad, maskeli ad ya da gerçek kampanya kaydı yok.
const kimlik = { kampanyaKodu: 'TEST01', platform: 'fonbulucu', campaignId: 1, durum: 'suruyor' as const, platformToplami: 1000, platformYatirimci: 3 };
const y = (gun: string, tutar: number, kurumsal = false): Yatirim => ({ gun, tutar, kurumsal });

test('tek yatırım: HHI 10.000, en büyük pay %100', () => {
  const o = ozetle([y('2026-01-01', 1000)], kimlik);
  assert.equal(o.hhi, 10_000);
  assert.equal(o.enBuyukPay, 100);
  assert.equal(o.yarisiniGetiren, 1);
});

test('eşit n yatırım: HHI 10.000/n', () => {
  const o = ozetle(Array.from({ length: 4 }, () => y('2026-01-01', 250)), kimlik);
  assert.equal(o.hhi, 2_500);
  assert.equal(o.yarisiniGetiren, 2);
  assert.equal(o.ilk50Pay, 100);
});

test('0 TL kayıtlar atılır', () => {
  const o = ozetle([y('2026-01-01', 1000), y('2026-01-01', 0)], kimlik);
  assert.equal(o.yatirimSayisi, 1);
});

test('boş günler 0 ile doldurulur, ay sonu geçilir', () => {
  const o = ozetle([y('2026-01-30', 600), y('2026-02-02', 400)], kimlik);
  assert.deepEqual(o.gunluk, [
    { tarih: '2026-01-30', tutar: 600 },
    { tarih: '2026-01-31', tutar: 0 },
    { tarih: '2026-02-01', tutar: 0 },
    { tarih: '2026-02-02', tutar: 400 },
  ]);
});

test('saatlik seri: boş saatler 0, gece yarısı geçilir; saatsiz kayıt seriye girmez', () => {
  const o = ozetle([{ gun: '2026-01-01', saat: 22, tutar: 600, kurumsal: false }, { gun: '2026-01-02', saat: 1, tutar: 400, kurumsal: false }, y('2026-01-02', 5)], { ...kimlik, platformToplami: 1005 });
  assert.deepEqual(
    o.saatlik.map((s) => [s.saat, s.tutar]),
    [['2026-01-01T22', 600], ['2026-01-01T23', 0], ['2026-01-02T00', 0], ['2026-01-02T01', 400]],
  );
});

test('saatlik seri uzun kampanyada tutulmaz', () => {
  const o = ozetle([{ gun: '2026-01-01', saat: 10, tutar: 500, kurumsal: false }, { gun: '2026-01-20', saat: 10, tutar: 500, kurumsal: false }], kimlik);
  assert.deepEqual(o.saatlik, []);
});

test('sık tutarlar, en küçük yatırım, gün × saat ızgarası', () => {
  const z = (gun: string, saat: number, tutar: number): Yatirim => ({ gun, saat, tutar, kurumsal: false });
  const o = ozetle([z('2026-01-01', 10, 500), z('2026-01-01', 10, 500), z('2026-01-01', 23, 2_000), z('2026-01-02', 0, 2_000), z('2026-01-02', 9, 100)], { ...kimlik, platformToplami: 5_100 });
  assert.deepEqual(o.sikTutarlar, [{ tutar: 2_000, adet: 2 }, { tutar: 500, adet: 2 }, { tutar: 100, adet: 1 }]);
  assert.equal(o.enKucuk, 100);
  assert.deepEqual(o.gunSaatAdet!.map((g) => [g.tarih, g.adet[0], g.adet[9], g.adet[10], g.adet[23], g.adet.length]), [
    ['2026-01-01', 0, 0, 2, 1, 24],
    ['2026-01-02', 1, 1, 0, 0, 24],
  ]);
});

test('yarıya ve hedefe ulaşma saati: ilk yatırımın saatinden; ulaşılmazsa ya da saat eksikse null', () => {
  const z = (gun: string, saat: number, tutar: number): Yatirim => ({ gun, saat, tutar, kurumsal: false });
  const liste = [z('2026-01-01', 22, 300), z('2026-01-02', 1, 300), z('2026-01-02', 5, 400)];
  const o = ozetle(liste, { ...kimlik, hedef: 900 });
  assert.equal(o.yariyaSaat, 3);
  assert.equal(o.hedefeSaat, 7);
  assert.equal(ozetle(liste, { ...kimlik, hedef: 5_000 }).hedefeSaat, null);
  assert.equal(ozetle([...liste, y('2026-01-02', 1)], { ...kimlik, hedef: 900 }).yariyaSaat, null);
});

test('dilimler, ortanca, kurumsal pay', () => {
  const o = ozetle([y('2026-01-01', 500), y('2026-01-01', 2_000, true), y('2026-01-01', 300_000)], { ...kimlik, platformToplami: 302_500 });
  assert.deepEqual(
    o.dilimler.map((d) => d.yatirim),
    [1, 1, 0, 0, 0, 1],
  );
  assert.equal(o.ortanca, 2_000);
  assert.ok(Math.abs(o.kurumsalPay - (2_000 / 302_500) * 100) < 1e-5);
  assert.equal(o.enBuyukKurumsal, false);
  assert.equal(o.uyari, null);
});

test('platform toplamıyla %1’den büyük fark ya da okunamayan toplam uyarı verir', () => {
  assert.equal(ozetle([y('2026-01-01', 990)], kimlik).uyari, null);
  assert.match(ozetle([y('2026-01-01', 980)], kimlik).uyari ?? '', /platform toplamı/);
  assert.match(ozetle([y('2026-01-01', 1000)], { ...kimlik, platformToplami: null }).uyari ?? '', /okunamadı/);
});

test('kurumsal tespit', () => {
  assert.ok(kurumsalMi('Örnek Girişim Sermayesi Yatırım Fonu'));
  assert.ok(kurumsalMi('ÖRNEK GSYF'));
  assert.ok(kurumsalMi('Deneme Teknoloji A.Ş.'));
  assert.ok(!kurumsalMi('A*** B***'));
  assert.ok(!kurumsalMi('Fonda Yılmaz'));
});

test('yoğunluk eşikleri', () => {
  assert.equal(yogunluk(999), 'Dağınık');
  assert.equal(yogunluk(1_000), 'Orta yoğunluk');
  assert.equal(yogunluk(1_800), 'Yüksek yoğunluk');
});

test('ozetBul kampanya koduyla eşler, uyarılı özeti vermez', () => {
  const o = ozetle([y('2026-01-01', 1000)], kimlik);
  assert.equal(ozetBul('https://invest.example.com/kampanya/TEST01', [o]), o);
  assert.equal(ozetBul('https://invest.example.com/kampanya/TEST02', [o]), null);
  assert.equal(ozetBul(undefined, [o]), null);
  assert.equal(ozetBul('https://invest.example.com/kampanya/TEST01', [{ ...o, uyari: 'x' }]), null);
});

test('özet adsızdır: hiçbir alanda harf+*** kalıbı yok', () => {
  const o = ozetle([y('2026-01-01', 1000, true)], kimlik);
  assert.doesNotMatch(JSON.stringify(o), /\p{L}\*{2,}/u);
});

test('hedefYolu: kalan tutar kalan günlere, gelen geçen günlere bölünür; hedefi aşan ya da biten kampanyada yok', () => {
  const o = ozetle([y('2026-12-15', 600), y('2026-12-16', 300)], { ...kimlik, platformToplami: 900, hedef: 3_900, bitis: '2026-12-26' }, '2026-12-16T21:00:00Z');
  // Özet İstanbul'da 17 Aralık 00:00: kalan 10 gün (17–26), geçen 3 gün (15–17).
  assert.deepEqual(hedefYolu(o), { kalan: 3_000, kalanGun: 10, gerekenGunluk: 300, gelenGunluk: 300, gecenGun: 3 });
  assert.equal(hedefYolu({ ...o, hedef: 900 }), null);
  assert.equal(hedefYolu({ ...o, durum: 'bitti' }), null);
  assert.equal(hedefYolu({ ...o, bitis: null }), null);
});

test('platformKarsilastirma: yalnız aynı platformun kapanmış, uyarısız özetleri; eşiğin altında boş', () => {
  const ozet = (kod: string, tutarlar: number[], durum: 'bitti' | 'suruyor' = 'bitti', platform = 'fonbulucu') =>
    ozetle(tutarlar.map((t) => y('2026-01-01', t)), { ...kimlik, kampanyaKodu: kod, durum, platform, platformToplami: tutarlar.reduce((a, b) => a + b, 0) });
  const bu = ozet('BU0001', [100, 100, 800], 'suruyor');
  const otekiler = Array.from({ length: KARSILASTIRMA_ESIGI }, (_, i) => ozet(`OT000${i}`, [100 * (i + 1), 100]));
  assert.deepEqual(platformKarsilastirma(bu, otekiler.slice(1)), []);
  const g = [...otekiler, ozet('SR0001', [5], 'suruyor'), ozet('PL0001', [5], 'bitti', 'baska'), { ...ozet('UY0001', [5]), uyari: 'x' }];
  const o = platformKarsilastirma(bu, g).find((k) => k.olcu === 'ortanca')!;
  // Ötekilerin ortancaları: 100, 150, 200, 250, 300.
  assert.deepEqual(o, { olcu: 'ortanca', bu: 100, ortanca: 200, enAz: 100, enCok: 300, altinda: 0, n: 5 });
});
