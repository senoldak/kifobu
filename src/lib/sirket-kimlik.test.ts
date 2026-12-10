import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eslestir, kayitOku, unvanAnahtari, type GleifKaydi } from './sirket-kimlik.ts';
import iller from '../data/kfs/iller.json' with { type: 'json' };

const IL = Object.keys(iller.iller);

const kayit = (ad: string, ek: { lei?: string; creationDate?: string | null; city?: string; registeredAs?: string | null } = {}): GleifKaydi => ({
  attributes: {
    lei: ek.lei ?? '789000TQZVGF3WV4OT12',
    entity: {
      legalName: { name: ad },
      registeredAs: ek.registeredAs === undefined ? '0069159004600001' : ek.registeredAs,
      creationDate: ek.creationDate === undefined ? '2025-05-27T22:00:00Z' : ek.creationDate,
      status: 'ACTIVE',
      legalAddress: { city: ek.city ?? 'ANKARA' },
    },
    registration: { status: 'ISSUED', lastUpdateDate: '2026-06-03T12:00:00Z' },
  },
});

test('unvanAnahtari büyük-küçük harf, i/İ ve şirket türü yazımını yok sayar', () => {
  assert.equal(unvanAnahtari('Aircar Teknoloji ve Havacılık A.Ş.'), unvanAnahtari('AIRCAR TEKNOLOJİ VE HAVACILIK ANONİM ŞİRKETİ'));
  const a = unvanAnahtari('NATURİGA GIDA ANONİM ŞİRKETİ');
  for (const y of ['NATURİGA GIDA A.Ş.', 'NATURİGA GIDA AŞ', 'NATURİGA  GIDA A.Ş', 'Naturiga Gıda Anonim Şirketi', 'NATURİGA GIDA ANONİM ŞİRTKETİ']) assert.equal(unvanAnahtari(y), a, y);
});

test('katla Â, Î, Û harflerini A, I, U\'ya katlar (boşluğa çevirmez)', () => {
  assert.equal(unvanAnahtari('Âlem Îman Ûtopya Anonim Şirketi'), unvanAnahtari('ALEM IMAN UTOPYA A.Ş.'));
  assert.equal(unvanAnahtari('âlem îman ûtopya'), 'ALEM IMAN UTOPYA');
});

test('kayitOku Türkiye gününü, ili ve MERSİS numarasını verir', () => {
  const k = kayitOku(kayit('ANCYRA STÜDYO YAZILIM ANONİM ŞİRKETİ'), IL);
  assert.deepEqual(k, {
    lei: '789000TQZVGF3WV4OT12', unvan: 'ANCYRA STÜDYO YAZILIM ANONİM ŞİRKETİ', mersis: '0069159004600001', kurulus: '2025-05-28',
    il: 'Ankara', varlik: 'ACTIVE', kayit: 'ISSUED', guncelleme: '2026-06-03T12:00:00Z',
  });
  assert.equal(kayitOku(kayit('X', { creationDate: '2009-03-01T21:00:00Z' }), IL).kurulus, '2009-03-02');
  assert.equal(kayitOku(kayit('X', { creationDate: null }), IL).kurulus, null);
  assert.equal(kayitOku(kayit('X', { registeredAs: '' }), IL).mersis, null);
  for (const [sehir, beklenen] of [['ESKISEHIR', 'Eskişehir'], ['ESKİŞEHİR', 'Eskişehir'], ['İSTANBUL', 'İstanbul'], ['ISTANBUL', 'İstanbul'], ['IĞDIR', 'Iğdır'], ['ATAŞEHİR', 'Ataşehir']]) {
    assert.equal(kayitOku(kayit('X', { city: sehir }), IL).il, beklenen, sehir);
  }
});

test('kayitOku çözülemeyen kuruluş tarihinde fırlatmaz, kurulus null olur', () => {
  assert.equal(kayitOku(kayit('X', { creationDate: 'bozuk' }), IL).kurulus, null);
});

test('eslestir yalnız tekil tam eşleşmeyi kabul eder', () => {
  const dogru = kayit('PROTEİN STÜDYO GIDA SANAYİ VE TİCARET ANONİM ŞİRKETİ', { lei: 'A' });
  assert.equal(eslestir('PROTEİN STÜDYO GIDA SANAYİ VE TİCARET A.Ş.', [kayit('PROTEİN YAPI ANONİM ŞİRKETİ'), dogru]), dogru);
  assert.equal(eslestir('PROTEİN STÜDYO GIDA SANAYİ VE TİCARET A.Ş.', [dogru, kayit('PROTEIN STUDYO GIDA SANAYI VE TICARET A.S.', { lei: 'B' })]), null);
  assert.equal(eslestir('GÜRLER GLOBAL A.Ş.', [kayit('GÜRLER GLOBAL MAĞAZACILIK SANAYİ VE TİCARET ANONİM ŞİRKETİ')]), null);
  assert.equal(eslestir('X A.Ş.', []), null);
});

// ── Girişim sayfası ─────────────────────────────────────────────────────
import { kunyeKimlik, orgLd, type SirketKimligi } from './sirket-kimlik.ts';

const K: SirketKimligi = { lei: '789000TQZVGF3WV4OT12', unvan: 'ANCYRA', mersis: '0069159004600001', kurulus: '2025-05-28', il: 'Ankara', varlik: 'LAPSED', kayit: 'LAPSED', guncelleme: null };

test('kunyeKimlik künye satırlarını verir, durum bilgisi vermez', () => {
  assert.equal(kunyeKimlik(undefined), null);
  assert.deepEqual(kunyeKimlik(K), { sonradan: false, kurulus: '28.05.2025', merkez: 'Ankara', lei: K.lei, mersis: K.mersis, gleifUrl: 'https://search.gleif.org/#/record/789000TQZVGF3WV4OT12' });
  assert.deepEqual(kunyeKimlik({ ...K, kurulus: null, il: null, mersis: null }), { sonradan: false, kurulus: null, merkez: null, lei: K.lei, mersis: null, gleifUrl: 'https://search.gleif.org/#/record/789000TQZVGF3WV4OT12' });
});

test('orgLd boş alanları çıkarır, leiCode ve legalName her zaman var', () => {
  assert.deepEqual(orgLd(K), { leiCode: K.lei, legalName: K.unvan, foundingDate: '2025-05-28', address: { '@type': 'PostalAddress', addressLocality: 'Ankara', addressCountry: 'TR' } });
  assert.deepEqual(orgLd({ ...K, kurulus: null, il: null }), { leiCode: K.lei, legalName: K.unvan, address: { '@type': 'PostalAddress', addressCountry: 'TR' } });
  assert.deepEqual(orgLd(undefined), {});
});

test('kuruluş ilk kampanyadan sonraysa künye bunu söyler', () => {
  assert.equal(kunyeKimlik({ ...K, kurulus: '2021-10-08' }, '2021-06-28')?.sonradan, true);
  assert.equal(kunyeKimlik({ ...K, kurulus: '2019-10-10' }, '2025-11-04')?.sonradan, false);
  assert.equal(kunyeKimlik({ ...K, kurulus: null }, '2025-11-04')?.sonradan, false);
});
