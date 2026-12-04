import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KALEMLER, bulunamayanlar, degisim, girisimSlug, haberMetni, kalemDegeri, milyonMetin, payFiyatiKontrol,
  platformKarnesi, sonRapor, topluTablo,
} from './faaliyet.ts';
import type { Girisim, Kalemler, Rapor } from './faaliyet-tipler.ts';

const bos: Kalemler = { satis: null, brut: null, faaliyet: null, net: null, amortisman: null, donen: null, duran: null, netBorc: null, ozkaynak: null };

const kivi: Girisim = {
  ad: 'KİVİERP', platform: 'fonangels',
  turlar: [{ ad: 'KİVİERP', ytb: 26_878_015.16, sermaye: 4_111_693, payFiyati: 7.3, fat: '2022-12-28' }],
  raporlar: [{
    yil: 2024, durum: 'bulundu', kaynak: 'excel-2024',
    cari: { ...bos, satis: 69_048_397.49, net: 33_642_828.67, ozkaynak: 79_224_916.59, netBorc: -67_660_806.76 },
    onceki: { ...bos, satis: 2_502_893.5, net: -2_054_184.21, ozkaynak: 35_465_542.04, netBorc: -35_324_306 },
  }],
};
const rapor = (yil: number, durum: Rapor['durum'], cari?: Kalemler): Rapor => ({ yil, durum, cari, kaynak: 'excel-2024' });
const gir = (ad: string, platform: string, raporlar: Rapor[], fat?: string, ytb?: number): Girisim =>
  ({ ad, platform, turlar: [{ ad, fat, ytb }], raporlar });

test('FAVÖK = faaliyet + amortisman; amortisman yoksa null', () => {
  assert.equal(kalemDegeri({ ...bos, faaliyet: 1_089_317.08, amortisman: 460_984.23 }, 'favok'), 1_550_301.31);
  assert.equal(kalemDegeri({ ...bos, faaliyet: 100 }, 'favok'), null);
  assert.equal(kalemDegeri({ ...bos, donen: 10, duran: 5 }, 'toplam'), 15);
  assert.equal(kalemDegeri(undefined, 'satis'), null);
  assert.equal(KALEMLER.length, 10);
});

test('değişim kalıpları', () => {
  assert.deepEqual(degisim(2_502_893.5, 69_048_397.49, 'satis'), { metin: '+%2.658,74', yon: 'art' });
  assert.deepEqual(degisim(-1_707_137.25, 58_634_489.26, 'brut'), { metin: 'zarardan kâra geçti', yon: 'art' });
  assert.deepEqual(degisim(100, -50, 'net'), { metin: 'kârdan zarara geçti', yon: 'az' });
  assert.deepEqual(degisim(-100, -50, 'net'), { metin: 'zarar küçüldü', yon: 'art' });
  assert.deepEqual(degisim(-50, -100, 'net'), { metin: 'zarar büyüdü', yon: 'az' });
  assert.deepEqual(degisim(0, 50, 'satis'), { metin: 'önceki yıl yok', yon: 'yok' });
  assert.deepEqual(degisim(null, 50, 'satis'), { metin: '—', yon: 'yok' });
  assert.deepEqual(degisim(35_465_542.04, 79_224_916.59, 'ozkaynak'), { metin: '+%123,38', yon: 'art' });
  assert.deepEqual(degisim(-35_324_306, -67_660_806.76, 'netBorc'), { metin: 'net nakit +%91,54', yon: 'art' });
  assert.deepEqual(degisim(200, 100, 'satis'), { metin: '-%50,00', yon: 'az' });
});

test('milyon metni kesilir', () => {
  assert.equal(milyonMetin(69_048_397.49), '69,04 milyon TL');
  assert.equal(milyonMetin(850_400), '850 bin TL');
});

test('slug ve son rapor', () => {
  assert.equal(girisimSlug(kivi), 'kivierp');
  assert.equal(sonRapor(kivi)?.yil, 2024);
  assert.equal(sonRapor(gir('X', 'p', [rapor(2024, 'bulunamadi')])), undefined);
});

test('karne: FAT yıldan sonraysa beklenmez', () => {
  const liste = [
    gir('A', 'fonangels', [rapor(2024, 'bulundu', bos)]),
    gir('B', 'fonangels', [rapor(2024, 'bulunamadi')]),
    gir('C', 'fonangels', [rapor(2024, 'bulunamadi')], '2025-02-17'),
  ];
  assert.deepEqual(platformKarnesi(liste, 2024), [{ platform: 'fonangels', yil: 2024, bulundu: 1, beklenen: 2, oran: '%50,00' }]);
  const b = bulunamayanlar(liste, 2024, new Date(2026, 9, 20));
  assert.equal(b.length, 1);
  assert.equal(b[0].g.ad, 'B');
  assert.equal(b[0].ay, null);
  const b2 = bulunamayanlar([gir('D', 'p', [rapor(2024, 'bulunamadi')], '2022-12-28')], 2024, new Date(2026, 9, 20));
  assert.equal(b2[0].ay, 45);
});

test('toplu tablo: rakamsız girişim girmez, satışa göre sıralı, null kalem "—"', () => {
  const kucuk = gir('KÜÇÜK', 'p', [rapor(2024, 'bulundu', { ...bos, satis: 1_000_000, net: 100_000 })], undefined, 5_000_000);
  const rakamsiz = gir('YOK', 'p', [rapor(2024, 'bulunamadi')]);
  const t = topluTablo([kucuk, rakamsiz, kivi]);
  assert.deepEqual(t.map((s) => s.g.ad), ['KİVİERP', 'KÜÇÜK']);
  assert.equal(t[0].satisDegisim.metin, '+%2.658,74');
  assert.equal(t[0].netMarj, '%48,72');
  assert.equal(t[0].ytb, 26_878_015.16);
  assert.equal(t[1].satisDegisim.metin, '—');
  assert.equal(t[1].ozkaynak, null);
  assert.equal(t[1].netBorc, null);
  assert.equal(t[1].carpan, '5,00x');
  const tek = topluTablo([gir('Z', 'p', [rapor(2024, 'bulundu', bos)])])[0];
  assert.equal(tek.netMarj, '—');
  assert.equal(tek.carpan, '—');
  assert.equal(tek.ytb, null);
  assert.ok(!JSON.stringify(t).includes('NaN'));
});

test('pay fiyatı kontrolü', () => {
  assert.deepEqual(payFiyatiKontrol({ ad: 'KİVİERP', ytb: 26_878_015.16, sermaye: 4_111_693, payFiyati: 7.3 }), { gosterilen: 7.3, tutmuyor: true });
  assert.equal(payFiyatiKontrol({ ad: 'NATURİGA', ytb: 41_666_667, sermaye: 6_050_000, payFiyati: 6.89 }).tutmuyor, false);
  assert.deepEqual(payFiyatiKontrol({ ad: 'X' }), { gosterilen: null, tutmuyor: false });
});

test('haber metni: tablo dışı rakam ve sıfat yok', () => {
  const { baslik, govde } = haberMetni(kivi, kivi.raporlar.find((r) => r.yil === 2024)!);
  assert.equal(baslik, 'KİVİERP 2024 YILI FAALİYET RAPORUNU YAYIMLADI');
  assert.match(govde, /fonangels üzerinden 28\.12\.2022 tarihinde fon aktarımı yapılan KİVİERP/);
  assert.match(govde, /satışlar 2023'te 2,50 milyon TL, 2024'te 69,04 milyon TL/);
  assert.match(govde, /2,05 milyon TL net zarardan 2024'te 33,64 milyon TL net kâra geçti/);
  assert.match(govde, /\(\+%123,38\)/);
  assert.match(govde, /mali borçlarını 67,66 milyon TL aşıyor/);
  assert.doesNotMatch(govde, /öne çıktı|güçlendir|korun/);
});

test('haber metni: ilk yıl (önceki yok) çökmez', () => {
  const g = gir('YENİ', 'p', [rapor(2024, 'bulundu', { ...bos, satis: 2_000_000 })]);
  const { govde } = haberMetni(g, g.raporlar[0]);
  assert.match(govde, /^p üzerinden fonlanan YENİ/);
  assert.doesNotMatch(govde, /NaN|undefined/);
});

test('sıfır geçişleri: net borç, özkaynak ve diğer bilanço kalemleri', () => {
  assert.deepEqual(degisim(100, -50, 'netBorc'), { metin: 'net borçtan net nakde geçti', yon: 'art' });
  assert.deepEqual(degisim(-100, 50, 'netBorc'), { metin: 'net nakitten net borca geçti', yon: 'az' });
  assert.deepEqual(degisim(100, 200, 'netBorc'), { metin: '+%100,00', yon: 'az' });
  assert.deepEqual(degisim(200, 100, 'netBorc'), { metin: '-%50,00', yon: 'art' });
  assert.deepEqual(degisim(-100, -150, 'netBorc'), { metin: 'net nakit +%50,00', yon: 'art' });
  assert.deepEqual(degisim(-100, -50, 'netBorc'), { metin: 'net nakit -%50,00', yon: 'az' });
  assert.deepEqual(degisim(100, -50, 'ozkaynak'), { metin: 'eksiye döndü', yon: 'az' });
  assert.deepEqual(degisim(-100, 50, 'donen'), { metin: 'artıya döndü', yon: 'art' });
});

test('haber metni: özkaynak sıfır geçişi yüzdesiz', () => {
  const mk = (e: number, y: number) => gir('T', 'p', [{ yil: 2024, durum: 'bulundu', kaynak: 'excel-2024',
    cari: { ...bos, ozkaynak: y }, onceki: { ...bos, ozkaynak: e } }]);
  let g = mk(3_000_000, -2_000_000);
  assert.match(haberMetni(g, g.raporlar[0]).govde, /Özkaynaklar 3,00 milyon TL'den eksi 2,00 milyon TL'ye indi\./);
  g = mk(-2_000_000, 3_000_000);
  const t = haberMetni(g, g.raporlar[0]).govde;
  assert.match(t, /Özkaynaklar eksi 2,00 milyon TL'den 3,00 milyon TL'ye çıktı\./);
  assert.doesNotMatch(t, /%/);
});
