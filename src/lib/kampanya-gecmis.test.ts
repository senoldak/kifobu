import { test } from 'node:test';
import assert from 'node:assert/strict';
import { degerleme, gecmisGirisimler, oncekiTurlar, gerceklesme, kampanyaCapasi, ortalamaYatirim, type GecmisKampanya } from './kampanya-gecmis.ts';
import veri from '../data/kampanya-gecmis.json' with { type: 'json' };

const k = (o: Partial<GecmisKampanya>): GecmisKampanya => ({
  anahtar: 'A', ad: 'A', tur: null, platform: 'p', durum: 'fonlandi', baslangic: '2023-01-01', bitis: null, hedef: 100, alinan: 120,
  payArz: 0.1, yatirimci: 10, nitelikli: null, sermaye: null, payFiyati: null, payGrubu: null, fonAktarim: null, sirket: null, url: null, ...o,
});

test('hesaplar: gerçekleşme, değerleme, ortalama', () => {
  assert.equal(gerceklesme(k({})), 120);
  assert.equal(degerleme(k({})), 1000);
  assert.equal(degerleme(k({ payArz: null })), null);
  assert.equal(ortalamaYatirim(k({})), 12);
  assert.equal(ortalamaYatirim(k({ yatirimci: 0 })), null);
});

test('turlar aynı girişimde, tarih sırasıyla toplanır', () => {
  const g = gecmisGirisimler([k({ tur: 2, baslangic: '2024-01-01', ad: 'COPRİNT', anahtar: 'C' }), k({ tur: 1, baslangic: '2022-01-01', ad: 'COPRINT', anahtar: 'C', sirket: 'CO PRİNT A.Ş.' })]);
  assert.equal(g.length, 1);
  assert.deepEqual(g[0].kampanyalar.map((x) => x.tur), [1, 2]);
  assert.equal(g[0].sirket, 'CO PRİNT A.Ş.');
  assert.equal(g[0].slug, 'coprint');
});

test('aynı slug\'a düşen farklı girişimler platformla ayrılır', () => {
  const g = gecmisGirisimler([k({ anahtar: 'X1', ad: 'Ortak', platform: 'fonbulucu' }), k({ anahtar: 'X2', ad: 'ORTAK', platform: 'fongogo' })]);
  assert.deepEqual(g.map((x) => x.slug).sort(), ['ortak-fonbulucu', 'ortak-fongogo']);
});

test('çapa yalnız turlu kampanyada', () => {
  assert.equal(kampanyaCapasi({ tur: 3 }), '#tur-3');
  assert.equal(kampanyaCapasi({ tur: null }), '');
});

test('veri dosyası: zorunlu alanlar dolu, slug\'lar tekil, tarihler geçerli', () => {
  const ks = veri.kampanyalar as GecmisKampanya[];
  assert.ok(ks.length >= 264);
  for (const x of ks) {
    assert.match(x.baslangic, /^\d{4}-\d{2}-\d{2}$/, x.ad);
    assert.ok(x.hedef > 0 && x.alinan >= 0, x.ad);
    assert.ok(x.durum === 'fonlandi' || x.durum === 'fonlanamadi', x.ad);
    if (x.bitis) assert.ok(x.bitis >= x.baslangic, x.ad);
  }
  const g = gecmisGirisimler(ks);
  assert.equal(new Set(g.map((x) => x.slug)).size, g.length);
});

test('her sekundery şirketi bir girişim sayfasına bağlı, girişim sayfaları var', async () => {
  const es = (await import('../data/girisim-pay-gruplari.json', { with: { type: 'json' } })).default as Record<string, string[]>;
  const sek = (await import('../data/sekundery/kampanyalar.json', { with: { type: 'json' } })).default as { sirketler: Record<string, unknown> };
  const sluglar = new Set(gecmisGirisimler(veri.kampanyalar as GecmisKampanya[]).map((g) => g.slug));
  const bagli = Object.values(es).flat();
  for (const kod of Object.keys(sek.sirketler)) assert.ok(bagli.includes(kod), `${kod} bağlı değil`);
  assert.equal(new Set(bagli).size, bagli.length, 'bir kod iki girişime bağlı');
  for (const s of Object.keys(es)) assert.ok(sluglar.has(s), `${s} girişim sayfası yok`);
});

test('oncekiTurlar: aynı platformda adı ya da anahtarı eşleşen, daha önce başlamış başka adresteki kampanyalar', () => {
  const liste = [
    k({ anahtar: 'ALFA', ad: 'ALFA', platform: 'fonbulucu', baslangic: '2025-11-04', url: 'https://x.test/kampanya/ESKI01' }),
    k({ anahtar: 'ALFA', ad: 'ALFA', platform: 'fonbulucu', baslangic: '2023-05-01', url: 'https://x.test/kampanya/ESKI00' }),
    k({ anahtar: 'ALFA', ad: 'ALFA', platform: 'fongogo', baslangic: '2024-01-01' }),
    k({ anahtar: 'BETA', ad: 'BETA', platform: 'fonbulucu', baslangic: '2024-01-01' }),
    k({ anahtar: 'ALFA', ad: 'ALFA', platform: 'fonbulucu', baslangic: '2026-12-15', url: 'https://x.test/kampanya/YENI01/' }),
  ];
  const t = oncekiTurlar({ ad: 'Alfa', platform: 'fonbulucu', url: 'https://x.test/kampanya/YENI01', baslangic: '2026-12-15' }, liste);
  assert.deepEqual(t.map((x) => x.url), ['https://x.test/kampanya/ESKI00', 'https://x.test/kampanya/ESKI01']);
});
