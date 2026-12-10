import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guncelle, type KimlikDosyasi } from './sirket-kimlik.ts';
import type { GleifKaydi } from '../src/lib/sirket-kimlik.ts';

const kayit = (lei: string, ad: string, status = 'ACTIVE'): GleifKaydi => ({
  attributes: {
    lei,
    entity: { legalName: { name: ad }, registeredAs: '0000000000000001', creationDate: '2021-07-04T22:00:00Z', status, legalAddress: { city: 'ANKARA' } },
    registration: { status: 'ISSUED', lastUpdateDate: '2026-12-01T22:00:00Z' },
  },
});

// Sahte GLEIF: lei filtresi ve fulltext araması; her isteği kaydeder.
function sahte(kayitlar: GleifKaydi[], { bozuk = 0 } = {}) {
  const istekler: string[] = [];
  let kalanBozuk = bozuk;
  const hent = async (u: string) => {
    istekler.push(u);
    if (kalanBozuk-- > 0) return { ok: true, status: 200, json: async () => JSON.parse('<html>') };
    const q = new URL(u).searchParams;
    const lei = q.get('filter[lei]');
    const metin = q.get('filter[fulltext]');
    const tam = q.get('filter[entity.legalName]');
    const data = tam !== null ? kayitlar.filter((r) => r.attributes.entity.legalName.name === tam)
      : lei ? kayitlar.filter((r) => lei.split(',').includes(r.attributes.lei))
      : kayitlar.filter((r) => r.attributes.entity.legalName.name.toLocaleUpperCase('tr').includes(String(metin).toLocaleUpperCase('tr')));
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  return { hent, istekler };
}
const bekleyen = () => {
  const cagrilar: number[] = [];
  return { bekle: async (ms: number) => void cagrilar.push(ms), cagrilar };
};
const onceki = (girisimler: KimlikDosyasi['girisimler']): KimlikDosyasi => ({
  guncelleme: '2026-12-01T00:00:00.000Z', kaynak: 'GLEIF', lisans: 'CC0 1.0', girisimler, eslesmeyen: [],
});
const kimlik = (lei: string, unvan: string, varlik = 'ACTIVE') => ({ lei, unvan, mersis: null, kurulus: null, il: null, varlik, kayit: 'ISSUED', guncelleme: null });

test('eşleşmiş girişim LEI ile tek istekte tazelenir; unvan değişse de bağlı kalır', async () => {
  const { hent, istekler } = sahte([kayit('L1', 'YENİ AD TEKNOLOJİ ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'a', sirket: 'ESKİ AD A.Ş.' }], onceki: onceki({ a: { ...kimlik('L1', 'ESKİ AD ANONİM ŞİRKETİ'), kaynakUnvan: 'ESKİ AD A.Ş.' } }), hent, ...bekleyen() });
  assert.equal(istekler.length, 1);
  assert.match(istekler[0], /filter%5Blei%5D=L1|filter\[lei\]=L1/);
  assert.equal(dosya.girisimler.a.unvan, 'YENİ AD TEKNOLOJİ ANONİM ŞİRKETİ');
  assert.equal(dosya.girisimler.a.kurulus, '2021-07-05');
});

test('yeni girişim önce MKK yazımındaki tam unvanla aranır', async () => {
  const { hent, istekler } = sahte([kayit('L2', 'NATURİGA GIDA ANONİM ŞİRKETİ'), kayit('L3', 'NATURİGA GIDA PAZARLAMA ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'n', sirket: 'Naturiga Gıda A.Ş.' }], hent, ...bekleyen() });
  assert.equal(istekler.length, 1);
  const q = new URL(istekler[0]).searchParams;
  assert.equal(q.get('filter[entity.legalName]'), 'NATURİGA GIDA ANONİM ŞİRKETİ');
  assert.equal(q.get('filter[entity.legalAddress.country]'), 'TR');
  assert.equal(dosya.girisimler.n.lei, 'L2');
});

// GLEIF araması İ ile I'yı ayırır: "Aircar" kaydı "AIRCAR" diye yazılmış, Türkçe büyük harf "AİRCAR" bulmaz.
test('Türkçe büyük harf bulamazsa düz büyük harfle yeniden aranır', async () => {
  const { hent, istekler } = sahte([kayit('L8', 'AIRCAR TEKNOLOJİ VE HAVACILIK ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'a', sirket: 'Aircar Teknoloji ve Havacılık A.Ş.' }], hent, ...bekleyen() });
  assert.deepEqual(istekler.map((u) => new URL(u).searchParams.get('filter[fulltext]')), [null, 'AİRCAR', 'AIRCAR']);
  assert.equal(dosya.girisimler.a.lei, 'L8');
});

// Elle eşleme ayrı, elle düzenlenen dosyadadır (src/data/sirket-kimlik-elle.json): bot dosyası onu yazmaz, taşımaz.
test('elle eşleme girdi olarak verilir, ad aramasından önce gelir ve bot dosyasına yazılmaz', async () => {
  const { hent, istekler } = sahte([kayit('L4', 'GÜRLER GLOBAL MAĞAZACILIK SANAYİ VE TİCARET ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'g', sirket: 'GÜRLER GLOBAL A.Ş.' }], elle: { g: 'L4' }, hent, ...bekleyen() });
  assert.equal(istekler.length, 1);
  assert.equal(dosya.girisimler.g.lei, 'L4');
  assert.equal('elle' in dosya, false);
});

test('hiçbir girişim slug\'ına uymayan elle anahtarı uyarı olarak bildirilir', async () => {
  const { hent } = sahte([kayit('L4', 'A ANONİM ŞİRKETİ'), kayit('L5', 'B ANONİM ŞİRKETİ')]);
  const { uyarilar } = await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], elle: { a: 'L4', eski_slug: 'L5' }, hent, ...bekleyen() });
  assert.equal(uyarilar.length, 1);
  assert.match(uyarilar[0], /eski_slug/);
});

test('çözülemeyen GLEIF kuruluş tarihi yalnız o kaydı etkiler: tarih yok, uyarı var, çalışma sürer', async () => {
  const bozuk = kayit('L1', 'A ANONİM ŞİRKETİ');
  bozuk.attributes.entity.creationDate = 'dün akşam';
  const { hent } = sahte([bozuk, kayit('L2', 'B ANONİM ŞİRKETİ')]);
  const { dosya, uyarilar } = await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }, { slug: 'b', sirket: 'B A.Ş.' }], hent, ...bekleyen() });
  assert.equal(dosya.girisimler.a.lei, 'L1');
  assert.equal(dosya.girisimler.a.kurulus, null);
  assert.equal(dosya.girisimler.b.kurulus, '2021-07-05');
  assert.equal(uyarilar.length, 1);
  assert.match(uyarilar[0], /a.*dün akşam|dün akşam.*a/);
});

test('son kampanya unvanı eşleşmezse eski kampanyaların unvanları yeniden eskiye denenir; kaynakUnvan eşleşeni kaydeder', async () => {
  const { hent } = sahte([kayit('L1', 'ESKİ ÇATI ANONİM ŞİRKETİ')]);
  const girisimler = [{ slug: 'a', sirket: 'YENİ ÇATI A.Ş.', eskiSirketler: ['ARA ÇATI A.Ş.', 'ESKİ ÇATI A.Ş.', 'YENİ ÇATI A.Ş.'] }];
  const { dosya, uyarilar } = await guncelle({ girisimler, hent, ...bekleyen() });
  assert.equal(dosya.girisimler.a.lei, 'L1');
  assert.equal(dosya.girisimler.a.kaynakUnvan, 'ESKİ ÇATI A.Ş.');
  assert.deepEqual(dosya.eslesmeyen, []);
  assert.deepEqual(uyarilar, []);
  // Sonraki çalıştırma: bağ korunur, LEI ile tek istekte tazelenir.
  const ikinci = sahte([kayit('L1', 'ESKİ ÇATI ANONİM ŞİRKETİ')]);
  const { dosya: d2 } = await guncelle({ girisimler, onceki: dosya, hent: ikinci.hent, ...bekleyen() });
  assert.equal(ikinci.istekler.length, 1);
  assert.equal(d2.girisimler.a.kaynakUnvan, 'ESKİ ÇATI A.Ş.');
});

test('hiçbir kampanya unvanı eşleşmezse eşleşmeyene son kampanya unvanı yazılır', async () => {
  const { hent } = sahte([]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'a', sirket: 'YENİ A.Ş.', eskiSirketler: ['ESKİ A.Ş.'] }], hent, ...bekleyen() });
  assert.deepEqual(dosya.eslesmeyen, [{ slug: 'a', sirket: 'YENİ A.Ş.' }]);
});

test('belirsiz ad eşleşmez, eşleşmeyenlere yazılır; unvanı olmayan girişim atlanır', async () => {
  const { hent } = sahte([kayit('L5', 'PROTEİN STÜDYO ANONİM ŞİRKETİ'), kayit('L6', 'PROTEİN STÜDYO ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'p', sirket: 'PROTEİN STÜDYO A.Ş.' }, { slug: 'u', sirket: null }], hent, ...bekleyen() });
  assert.deepEqual(dosya.girisimler, {});
  assert.deepEqual(dosya.eslesmeyen, [{ slug: 'p', sirket: 'PROTEİN STÜDYO A.Ş.' }]);
});

test('ACTIVE → INACTIVE geçişi bildirilir', async () => {
  const { hent } = sahte([kayit('L7', 'CLİCKSY YAZILIM ANONİM ŞİRKETİ', 'INACTIVE')]);
  const { gecisler } = await guncelle({ girisimler: [{ slug: 'c', sirket: 'CLİCKSY YAZILIM A.Ş.' }], onceki: onceki({ c: kimlik('L7', 'CLİCKSY YAZILIM ANONİM ŞİRKETİ') }), hent, ...bekleyen() });
  assert.deepEqual(gecisler, ['c: ACTIVE → INACTIVE']);
});

test('içerik değişmezse güncelleme tarihi değişmez', async () => {
  const { hent } = sahte([kayit('L1', 'A A.Ş.')]);
  const ilk = await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], hent, ...bekleyen(), simdi: new Date('2026-12-07T05:00:00Z') });
  const ikinci = await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], onceki: ilk.dosya, hent, ...bekleyen(), simdi: new Date('2026-12-14T05:00:00Z') });
  assert.equal(ilk.dosya.girisimler.a.lei, 'L1');
  assert.equal(ikinci.dosya.guncelleme, '2026-12-07T05:00:00.000Z');
});

test('JSON olmayan yanıt bir kez gelirse yeniden denenir, dört kez gelirse fırlar', async () => {
  const b = bekleyen();
  const bir = sahte([kayit('L1', 'A A.Ş.')], { bozuk: 1 });
  assert.equal((await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], hent: bir.hent, bekle: b.bekle })).dosya.girisimler.a.lei, 'L1');
  assert.ok(b.cagrilar.includes(15_000));
  const dort = sahte([], { bozuk: 4 });
  await assert.rejects(guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], hent: dort.hent, ...bekleyen() }));
});

test('istekler arasında 1,1 saniye beklenir', async () => {
  const b = bekleyen();
  const { hent, istekler } = sahte([]);
  await guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }, { slug: 'b', sirket: 'B A.Ş.' }, { slug: 'c', sirket: 'C A.Ş.' }], hent, bekle: b.bekle });
  assert.equal(istekler.length, 6); // her biri: tam unvan + ilk kelime
  assert.deepEqual(b.cagrilar, [1100, 1100, 1100, 1100, 1100]);
});

// ── Son inceleme düzeltmeleri ───────────────────────────────────────────
test('LEI toplu yanıtında eksik kayıt varsa fırlar (boş 200 veriyi silmesin)', async () => {
  const { hent } = sahte([]);
  await assert.rejects(
    guncelle({ girisimler: [{ slug: 'a', sirket: 'A A.Ş.' }], onceki: onceki({ a: { ...kimlik('L1', 'A ANONİM ŞİRKETİ'), kaynakUnvan: 'A A.Ş.' } }), hent, ...bekleyen() }),
    /L1/,
  );
});

test('kaynak unvan değişirse LEI bağı bırakılır ve adla yeniden eşlenir', async () => {
  const { hent, istekler } = sahte([kayit('L1', 'ESKİ YANLIŞ ANONİM ŞİRKETİ'), kayit('L9', 'DOĞRU ŞİRKET ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({
    girisimler: [{ slug: 'a', sirket: 'DOĞRU ŞİRKET A.Ş.' }],
    onceki: onceki({ a: { ...kimlik('L1', 'ESKİ YANLIŞ ANONİM ŞİRKETİ'), kaynakUnvan: 'ESKİ YANLIŞ A.Ş.' } }),
    hent, ...bekleyen(),
  });
  assert.equal(dosya.girisimler.a.lei, 'L9');
  assert.equal(dosya.girisimler.a.kaynakUnvan, 'DOĞRU ŞİRKET A.Ş.');
  assert.ok(istekler.every((u) => !new URL(u).searchParams.get('filter[lei]')));
});

// "BİLİŞİM" gibi yaygın ilk kelimede (TR'de 142 kayıt) hedef ilk 50 adayın dışına düşebilir: önce tam unvan sorulur.
test('tam unvan filtresi önce denenir', async () => {
  const { hent, istekler } = sahte([kayit('L10', 'BİLİŞİM SCHOOL EĞİTİM TEKNOLOJİLERİ ANONİM ŞİRKETİ')]);
  const { dosya } = await guncelle({ girisimler: [{ slug: 'b', sirket: 'BİLİŞİM SCHOOL EĞİTİM TEKNOLOJİLERİ A.Ş.' }], hent, ...bekleyen() });
  assert.equal(istekler.length, 1);
  assert.equal(new URL(istekler[0]).searchParams.get('filter[entity.legalName]'), 'BİLİŞİM SCHOOL EĞİTİM TEKNOLOJİLERİ ANONİM ŞİRKETİ');
  assert.equal(dosya.girisimler.b.lei, 'L10');
});
