// 18:00 bülteninin Telegram, LinkedIn ve Meta gönderimleri, bulten-otomasyon.yml'deki sırayla ve sahte ağla: iş kırmızı
// bitince mecmua-saat bütün kapanışı yeniden başlatır; giden hiçbir gönderi ikinci kez çıkmamalı.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEPO = fileURLToPath(new URL('../', import.meta.url));
const kok = mkdtempSync(path.join(os.tmpdir(), 'bulten-'));
after(() => rmSync(kok, { recursive: true, force: true }));

const SIR = { TELEGRAM_BOT_TOKEN: 'TG-GIZLI', LINKEDIN_ACCESS_TOKEN: 'LI-GIZLI', META_TOKEN: 'META-GIZLI' };
const BETIK = { telegram: 'bulten-telegram-gonder.ts', linkedin: 'bulten-linkedin-gonder.ts', meta: 'bulten-meta-gonder.ts' };
let sayac = 0;
function ortam() {
  const d = path.join(kok, String(++sayac));
  mkdirSync(path.join(d, 'src'), { recursive: true });
  for (const f of ['bulten-telegram-gonder.ts', 'bulten-linkedin-gonder.ts', 'bulten-meta-gonder.ts', 'linkedin-erisim.mjs', 'bulten-paylasim-kaydi.mjs', 'sahte-ag.mjs']) cpSync(path.join(DEPO, 'scripts', f), path.join(d, 'scripts', f));
  cpSync(path.join(DEPO, 'src/lib'), path.join(d, 'src/lib'), { recursive: true });
  cpSync(path.join(DEPO, 'package.json'), path.join(d, 'package.json'));
  for (const k of ['public', 'dist-bulten', 'src/data']) mkdirSync(path.join(d, k), { recursive: true });
  for (const g of ['post', 'story']) writeFileSync(path.join(d, `public/bulten-${g}.png`), g);
  writeFileSync(path.join(d, 'dist-bulten/bulten-metin.txt'), 'Bülten\n\nhttps://kifobu.com/gunluk-bulten/\n');
  const node = (args, ek = {}) => spawnSync(process.execPath, args, { cwd: d, encoding: 'utf8', env: { ...process.env, ...SIR, LINKEDIN_REFRESH_TOKEN: '', LINKEDIN_CLIENT_SECRET: '', INSTAGRAM_TOKEN: '', TELEGRAM_CHAT_ID: '@kanal,@gizli-grup:42', LINKEDIN_ORGANIZATION_URN: 'urn:org', META_PAGE_ID: 'sayfa', INSTAGRAM_USER_ID: 'ig', BULTEN_KAYIT: '1', MOTOR_URL: 'https://saat.example.com', MOTOR_ANAHTARI: 'MOTOR-GIZLI', SAHTE_AG: path.join(d, 'ag.json'), IZ: path.join(d, 'iz.txt'), ...ek } });
  /** Paylaşım adımı: bugün giden kanal atlanır, başarılı kanal işaretlenir (bulten-otomasyon.yml `paylas`). */
  const tur = (kanal, kurallar = [], ek) => {
    writeFileSync(path.join(d, 'ag.json'), JSON.stringify({ kurallar }));
    writeFileSync(path.join(d, 'iz.txt'), '');
    if (node(['scripts/bulten-paylasim-kaydi.mjs', 'gonderildi', kanal]).status === 0) return { kod: 0, istek: [], cikti: 'atlandı' };
    const r = node(['--experimental-strip-types', '--import', pathToFileURL(path.join(d, 'scripts/sahte-ag.mjs')).href, `scripts/${BETIK[kanal]}`], ek);
    if (r.status === 0) node(['scripts/bulten-paylasim-kaydi.mjs', 'isaretle', kanal]);
    return { kod: r.status, istek: readFileSync(path.join(d, 'iz.txt'), 'utf8').split('\n').filter(Boolean), cikti: r.stdout + r.stderr };
  };
  return { tur, kayit: () => readFileSync(path.join(d, 'src/data/bulten-paylasim.json'), 'utf8') };
}

const YAYIN = {
  telegram: [['kanal', '"@kanal"'], ['grup', '"@gizli-grup"']],
  linkedin: [['gönderi', '/v2/ugcPosts']],
  meta: [['Instagram', 'ig/media_publish'], ['Facebook post', '"published":"true"'], ['Facebook story', 'sayfa/photo_stories']],
};
const say = (kanal, ...turlar) => YAYIN[kanal].map(([, yol]) => turlar.flatMap((t) => t.istek).filter((x) => x.includes(yol)).length);
const BIRER = { telegram: [1, 1], linkedin: [1], meta: [2, 1, 1] }; // Instagram: post + story

for (const kanal of Object.keys(BETIK)) {
  test(`${kanal}: her hedefe bir kez gider, aynı gün ikinci kapanış hiçbir şey göndermez`, () => {
    const o = ortam();
    const a = o.tur(kanal);
    assert.equal(a.kod, 0, a.cikti);
    assert.deepEqual(say(kanal, a, o.tur(kanal)), BIRER[kanal]);
  });

  for (const [ad, yol] of YAYIN[kanal]) {
    for (const hata of ['zaman-asimi', 'html']) {
      test(`${kanal} ${ad}: yanıt kaybolursa (${hata}) yeniden gönderilmez, iş kırmızı biter`, () => {
        const o = ortam();
        const a = o.tur(kanal, [{ yol, hata, kez: 1 }]);
        assert.equal(a.kod, 1, a.cikti);
        const b = o.tur(kanal);
        assert.equal(b.kod, 0, b.cikti);
        assert.deepEqual(say(kanal, a, b), BIRER[kanal]);
        const bildirim = [a, b].flatMap((t) => t.istek).filter((x) => x.includes('/motor/kifobu/bildirim'));
        assert.equal(bildirim.length, 1, 'Redaksjon bir kez haber almalı');
        assert.doesNotMatch(bildirim[0], /GIZLI|gizli-grup/);
      });
    }

    test(`${kanal} ${ad}: açık ret sonrası ikinci kapanış yalnız düşeni gönderir`, () => {
      const o = ortam();
      const a = o.tur(kanal, [{ yol, durum: 400, govde: { ok: false, description: 'ret', message: 'ret', error: { message: 'ret' } }, kez: 1 }]);
      assert.equal(a.kod, 1, a.cikti);
      const b = o.tur(kanal);
      assert.equal(b.kod, 0, b.cikti);
      const beklenen = BIRER[kanal].map((n, i) => n + (YAYIN[kanal][i][0] === ad ? 1 : 0)); // reddedilen istek + yenisi
      assert.deepEqual(say(kanal, a, b), beklenen);
    });
  }

  test(`${kanal}: sırlar günlüğe, hedef kimlikleri kayda yazılmaz`, () => {
    const o = ortam();
    const a = o.tur(kanal, [{ yol: YAYIN[kanal].at(-1)[1], durum: 400, govde: { ok: false, ...{ telegram: { description: 'x TG-GIZLI' }, linkedin: { message: 'x LI-GIZLI' }, meta: { error: { message: 'x META-GIZLI SAYFA-GIZLI' } } }[kanal] }, kez: 1 }]);
    o.tur(kanal);
    assert.doesNotMatch(a.cikti + o.kayit(), /TG-GIZLI|LI-GIZLI|META-GIZLI|SAYFA-GIZLI/);
    assert.doesNotMatch(o.kayit(), /gizli-grup|42/);
  });
}

test('bağlantı kurulamadıysa Telegram ve Meta isteği yineler, gönderi bir kez gider', () => {
  const o = ortam();
  const t = o.tur('telegram', [{ yol: '"@kanal"', hata: 'baglanti', kez: 2 }]);
  const m = o.tur('meta', [{ yol: '"published":"true"', hata: 'baglanti', kez: 2 }]);
  assert.deepEqual([t.kod, m.kod], [0, 0], t.cikti + m.cikti);
  assert.deepEqual([say('telegram', t), say('meta', m)], [BIRER.telegram, BIRER.meta]);
});

test('elle gönderimde (BULTEN_KAYIT yok) kayda bakılmaz: sahibi bülteni yeniden gönderebilir', () => {
  const o = ortam();
  const a = o.tur('telegram', [{ yol: '"@gizli-grup"', durum: 400, govde: { ok: false }, kez: 1 }]);
  assert.equal(a.kod, 1);
  assert.deepEqual(say('telegram', o.tur('telegram', [], { BULTEN_KAYIT: '' })), [1, 1]);
});
