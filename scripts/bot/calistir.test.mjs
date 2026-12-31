// Bot turu baştan sona: calistir.mjs geçici bir kopyada gerçek süreç olarak çalışır; yalnız ağ sahtedir (sahte-ag.mjs).
// Parçaların kuralları uyarlayici.test.mjs'de; burada dosya, durum kaydı ve süreç kesilmesi birlikte sınanır:
// haber iki kez yazılmamalı, yarım kalan ya da model hatası alan haber kaybolmamalı.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sifrele } from './gizli.mjs';

const BOT = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(BOT, '../..');
const ANAHTAR = Buffer.alloc(32, 9);
const gecici = mkdtempSync(path.join(os.tmpdir(), 'kifobu-tur-'));
after(() => rmSync(gecici, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

const ORION = { ad: 'Orionlab', baslik: 'Orionlab sipariş panelini esnafa açtı', kaynakBaslik: 'Orionlab esnaf yazılımını duyurdu' };
const VERDA = { ad: 'Verdasoft', baslik: 'Verdasoft fırınlara özel takip aracı çıkardı', kaynakBaslik: 'Verdasoft fırıncılara takip aracı sundu' };
const UYDURMA = { ad: 'Kumpanika', baslik: 'Kumpanika kırtasiyeler için yeni liste hazırladı', kaynakBaslik: 'Kumpanika kırtasiyelere yöneldi', uydurmaRakam: 987 };

let sira = 0;
function kur(senaryo) {
  const kok = path.join(gecici, `site-${++sira}`);
  cpSync(BOT, path.join(kok, 'scripts/bot'), { recursive: true, filter: (k) => !/(\.test\.mjs|gomme-onbellek\.json|gorulen\.json|gizli-kaynaklar\.json)$/.test(k) });
  cpSync(path.join(SITE, 'src/lib'), path.join(kok, 'src/lib'), { recursive: true });
  mkdirSync(path.join(kok, 'src/data/yayin-odasi'), { recursive: true });
  writeFileSync(path.join(kok, 'package.json'), '{"type":"module"}');
  writeFileSync(path.join(kok, 'scripts/bot/gizli-kaynaklar.sifreli'), sifrele({ kaynaklar: [{ ad: 'Deneme Kaynağı', kisa: 'deneme', akis: 'https://haber.example.com/akis.xml', yerli: true }], medya: [] }, ANAHTAR));
  const o = { kok, durumDosyasi: path.join(kok, 'scripts/bot/gorulen.json'), senaryo: (s) => writeFileSync(path.join(kok, 'senaryo.json'), JSON.stringify(s)) };
  o.senaryo(senaryo);
  o.cagrilar = () => (existsSync(path.join(kok, 'cagrilar.jsonl')) ? readFileSync(path.join(kok, 'cagrilar.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x)) : []);
  o.taslaklar = () => o.cagrilar().filter((c) => c.tur === 'taslak').map((c) => c.ad);
  o.durum = () => JSON.parse(readFileSync(o.durumDosyasi, 'utf8'));
  return o;
}

/** Turu başlatır; bitince { kod, cikti }. oldur: koşul sağlanınca süreç zorla kapatılır. */
async function tur(o, { env = {}, oldur } = {}) {
  const { PATH, Path, SystemRoot, TEMP, TMP, HOME } = process.env;
  const c = spawn(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', pathToFileURL(path.join(o.kok, 'scripts/bot/sahte-ag.mjs')).href, 'scripts/bot/calistir.mjs'], {
    cwd: o.kok,
    env: { ...Object.fromEntries(Object.entries({ PATH, Path, SystemRoot, TEMP, TMP, HOME }).filter(([, v]) => v !== undefined)), KAYNAK_ANAHTARI: ANAHTAR.toString('base64'), GEMINI_API_KEY: 'sahte', GEMINI_KARAR: '0', GEMINI_ARALIK_MS: '1', GEMINI_BEKLE_CARPAN: '0', SAHTE_AG: o.kok, ...env },
  });
  let cikti = '';
  c.stdout.on('data', (d) => (cikti += d));
  c.stderr.on('data', (d) => (cikti += d));
  const bekci = setTimeout(() => c.kill('SIGKILL'), 60_000);
  const izle = oldur && setInterval(() => oldur() && c.kill('SIGKILL'), 50);
  const [kod, sinyal] = await new Promise((r) => c.on('close', (...x) => r(x)));
  clearTimeout(bekci);
  clearInterval(izle);
  assert.deepEqual(o.cagrilar().filter((x) => x.tur === 'bilinmeyen'), [], cikti);
  return { kod, sinyal, cikti };
}

const haberler = (kok) => {
  const k = path.join(kok, 'src/content/haberler');
  return existsSync(k) ? readdirSync(k).sort() : [];
};

test('karışık tur: biri yazılır, uydurma rakamlı düşer, model hatası alan bekler; sonraki turda yalnız bekleyen yazılır', async () => {
  const o = kur({ haberler: [ORION, UYDURMA, VERDA], bozuk: ['Verdasoft'] });
  const ilk = await tur(o);
  assert.equal(ilk.kod, 0, ilk.cikti);
  assert.deepEqual(haberler(o.kok).length, 1, ilk.cikti);
  assert.match(haberler(o.kok)[0], /^orionlab-/);
  assert.equal(Object.keys(o.durum().gorulen).length, 2, 'yazılan ve düşen görüldü, bekleyen görülmedi');
  assert.equal(Object.values(o.durum().hatalar)[0].sayi, 1);

  const once = o.taslaklar().length;
  o.senaryo({ haberler: [ORION, UYDURMA, VERDA] });
  const ikinci = await tur(o);
  assert.equal(ikinci.kod, 0, ikinci.cikti);
  assert.deepEqual(haberler(o.kok).map((x) => x.split('-')[0]), ['orionlab', 'verdasoft'], ikinci.cikti);
  assert.deepEqual([...new Set(o.taslaklar().slice(once))], ['Verdasoft'], 'karar verilmiş haber modele yeniden sorulmaz');
  assert.equal(Object.keys(o.durum().gorulen).length, 3);
});

test('süreç ilk haberden sonra öldürülür: yeniden başlayınca o haber ikinci kez yazılmaz, yarım kalan yazılır', async () => {
  const o = kur({ haberler: [ORION, VERDA], asili: ['Verdasoft'] });
  const ilk = await tur(o, { oldur: () => o.taslaklar().includes('Verdasoft') });
  assert.notEqual(ilk.kod, 0);
  assert.equal(haberler(o.kok).length, 1, ilk.cikti);
  assert.equal(existsSync(o.durumDosyasi), false, 'durum tur sonunda yazılır; kesilen tur iz bırakmadı');

  o.senaryo({ haberler: [ORION, VERDA] });
  const ikinci = await tur(o);
  assert.equal(ikinci.kod, 0, ikinci.cikti);
  assert.deepEqual(haberler(o.kok).map((x) => x.split('-')[0]), ['orionlab', 'verdasoft'], ikinci.cikti);
  assert.equal(o.taslaklar().filter((x) => x === 'Orionlab').length, 1);
});

test('model tümüyle kesikken hiçbir haber yazılmaz ve elenmez; dönünce yazılır', async () => {
  const o = kur({ haberler: [ORION], kesinti: true });
  const ilk = await tur(o);
  assert.equal(ilk.kod, 0, ilk.cikti);
  assert.deepEqual(haberler(o.kok), []);
  assert.deepEqual(o.durum().gorulen, {});
  o.senaryo({ haberler: [ORION] });
  const ikinci = await tur(o);
  assert.equal(haberler(o.kok).length, 1, ikinci.cikti);
});

test('bozuk durum dosyası: tur hata verir, dosyanın üstüne yazılmaz', async () => {
  const o = kur({ haberler: [ORION] });
  writeFileSync(o.durumDosyasi, '{"gorulen": {"yarim');
  const r = await tur(o);
  assert.notEqual(r.kod, 0);
  assert.equal(readFileSync(o.durumDosyasi, 'utf8'), '{"gorulen": {"yarim');
  assert.deepEqual(haberler(o.kok), []);
});

test('acil durdurma: açıksa tur sessizce biter, saate ulaşılamazsa iş kırmızı; ikisinde de modele gidilmez', async () => {
  const env = { MOTOR_URL: 'https://saat.example.com', MOTOR_ANAHTARI: 'sahte' };
  for (const [saat, kod] of [[{ durdu: true }, 0], ['yok', 1]]) {
    const o = kur({ haberler: [ORION], saat });
    const r = await tur(o, { env });
    assert.equal(r.kod, kod, r.cikti);
    assert.deepEqual(o.cagrilar(), []);
    assert.equal(existsSync(o.durumDosyasi), false);
  }
});

// ── Ortak motor modu (MOTOR_TUR=1, KAPI_MOD=acik: canlıdaki ayar) ─────────
// Motor kodu bu depoda yoktur; yan yana duran mecmua klasöründen alınır, yoksa (GitHub) testler atlanır.
// Motor değişince mecmua bu testleri MOTOR_SINAMA_DIZIN ile kendisi koşar (motor/site-turu.test.mjs).
const MOTOR = [process.env.MOTOR_SINAMA_DIZIN, path.join(SITE, '../mecmua/motor'), path.join(SITE, '../../mecmua/motor')].find((d) => d && existsSync(path.join(d, 'tur.mjs')));
const motorTesti = (ad, f) => test(`ortak motor: ${ad}`, { skip: MOTOR ? false : 'motor klasörü yok' }, f);
const MOTOR_ORTAMI = { MOTOR_TUR: '1', MOTOR_DIZIN: MOTOR, KAPI_MOD: 'acik', MOTOR_URL: 'https://saat.example.com', MOTOR_ANAHTARI: 'sahte' };
const motorla = (o, ek = {}) => tur(o, { ...ek, env: MOTOR_ORTAMI });
const defterDokumu = (o) => Object.values(JSON.parse(readFileSync(path.join(o.kok, 'defter.json'), 'utf8')));
const sayim = (o) => defterDokumu(o).map((k) => k.durum).sort();
const ilkler = (o) => haberler(o.kok).map((x) => x.split('-')[0]);

motorTesti('biri yazılır, uydurma rakamlı elenir, model hatası alan akıştan düşse de defterden yazılır', async () => {
  const o = kur({ haberler: [ORION, UYDURMA, VERDA], bozuk: ['Verdasoft'] });
  const ilk = await motorla(o);
  assert.equal(ilk.kod, 0, ilk.cikti);
  assert.deepEqual(ilkler(o), ['orionlab'], ilk.cikti);
  assert.deepEqual(sayim(o), ['bekliyor', 'elendi', 'yazildi']);
  assert.doesNotMatch(readFileSync(path.join(o.kok, 'defter.json'), 'utf8'), /example\.com|Deneme Kaynağı|fırıncılara/, 'deftere kaynak izi açık yazılmaz');

  const once = o.taslaklar().length;
  o.senaryo({ haberler: [ORION, UYDURMA, VERDA], akistaYok: ['Verdasoft'] });
  const ikinci = await motorla(o);
  assert.equal(ikinci.kod, 0, ikinci.cikti);
  assert.deepEqual(ilkler(o), ['orionlab', 'verdasoft'], ikinci.cikti);
  assert.deepEqual(sayim(o), ['elendi', 'yazildi', 'yazildi']);
  assert.deepEqual([...new Set(o.taslaklar().slice(once))], ['Verdasoft']);
});

motorTesti('süreç ilk haberden sonra öldürülür: haber ikinci kez yazılmaz, defterde bekleyen kalmaz', async () => {
  const o = kur({ haberler: [ORION, VERDA], asili: ['Verdasoft'] });
  const ilk = await motorla(o, { oldur: () => o.taslaklar().includes('Verdasoft') });
  assert.notEqual(ilk.kod, 0);
  assert.deepEqual(ilkler(o), ['orionlab'], ilk.cikti);
  assert.deepEqual(sayim(o), ['bekliyor', 'yazildi'], 'adaylar yazımdan önce, yazılan haber tur sonu beklenmeden deftere girer');

  o.senaryo({ haberler: [ORION, VERDA] });
  const ikinci = await motorla(o);
  assert.equal(ikinci.kod, 0, ikinci.cikti);
  assert.deepEqual(ilkler(o), ['orionlab', 'verdasoft'], ikinci.cikti);
  assert.equal(o.taslaklar().filter((x) => x === 'Orionlab').length, 1);
  assert.equal(sayim(o).includes('bekliyor'), false, ikinci.cikti);
});

motorTesti('sonuçlar deftere yazılamazsa iş kırmızı biter; sonraki turda haber ikinci kez yazılmaz', async () => {
  const o = kur({ haberler: [ORION], defterKesik: true });
  const ilk = await motorla(o);
  assert.equal(ilk.kod, 1, ilk.cikti);
  assert.deepEqual(ilkler(o), ['orionlab'], ilk.cikti);
  assert.equal(Object.keys(o.durum().gorulen).length, 1, 'yerel durum yine yazılır');

  o.senaryo({ haberler: [ORION] });
  const ikinci = await motorla(o);
  assert.equal(ikinci.kod, 0, ikinci.cikti);
  assert.deepEqual(ilkler(o), ['orionlab']);
  assert.equal(o.taslaklar().length, 1, ikinci.cikti);
});

motorTesti('yayın kapısı: kırmızı haber elenir; kota dolunca haber deneme sayılmadan bekler, sonra yazılır', async () => {
  const o = kur({ haberler: [ORION, VERDA], kapi: { Orionlab: 'kirmizi', Verdasoft: 'kota' } });
  const ilk = await motorla(o);
  assert.equal(ilk.kod, 0, ilk.cikti);
  assert.deepEqual(ilkler(o), [], ilk.cikti);
  assert.deepEqual(sayim(o), ['bekliyor', 'elendi']);
  const [bekleyen] = defterDokumu(o).filter((k) => k.durum === 'bekliyor');
  assert.equal(bekleyen.deneme, 0);
  assert.match(defterDokumu(o).find((k) => k.durum === 'elendi').gerekce, /^standart:kirmizi:/);

  o.senaryo({ haberler: [ORION, VERDA] });
  const ikinci = await motorla(o);
  assert.deepEqual(ilkler(o), ['verdasoft'], ikinci.cikti);
});

motorTesti('defter açılmıyorsa hiçbir haber yazılmaz, iş kırmızı biter', async () => {
  const o = kur({ haberler: [ORION], defterYok: true });
  const r = await motorla(o);
  assert.equal(r.kod, 1, r.cikti);
  assert.deepEqual(ilkler(o), []);
  assert.deepEqual(o.taslaklar(), []);
});
