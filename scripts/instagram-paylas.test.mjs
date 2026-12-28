import test from 'node:test';
import assert from 'node:assert/strict';
import { adresler, DENEME, igMetni, yayimlaDayanikli } from './instagram-paylas.mjs';

test('adresler: özet ve bülten için sayfa, post ve story', () => {
  assert.deepEqual(adresler('ozet', '2026-11-14'), {
    sayfa: 'https://kifobu.com/gunun-ozeti/2026-11-14/',
    post: 'https://kifobu.com/kapak/gunun-ozeti/dikey/2026-11-14.png',
    story: 'https://kifobu.com/kapak/gunun-ozeti/story/2026-11-14.png',
  });
  assert.equal(adresler('bulten', 'ogle-bulteni-14-kasim-2026').story, 'https://kifobu.com/kapak/story/ogle-bulteni-14-kasim-2026.png');
});

test('igMetni özet: Telegram metni, bağlantı satırı yok, etiketler; o günün etiketi yoksa null', () => {
  const html = '<meta name="gunun-ozeti" content="2026-11-14"><meta name="gunun-ozeti-paragraf" content="Paragraf &amp; devamı.">';
  assert.equal(
    igMetni('ozet', '2026-11-14', html),
    '📰 Günün Özeti · 14 Kasım 2026\n\nParagraf & devamı.\n\n#kitlefonlama #girişim #yatırım',
  );
  assert.equal(igMetni('ozet', '2026-11-15', html), null);
});

test('igMetni bülten: başlık ve maddeler; madde yoksa null', () => {
  const html = '<meta property="og:title" content="Öğle Bülteni — 14 Kasım 2026"><nav><li><a href="/hakkimizda/">X</a></li></nav>' +
    '<article><ul><li><a href="/haber/a/">FluoRok yatırım aldı</a></li><li><a href="/haber/b/">Q-CTRL &amp; unicorn</a></li></ul></article>';
  assert.equal(igMetni('bulten', 'ogle', html), '📰 Öğle Bülteni — 14 Kasım 2026\n\n• FluoRok yatırım aldı\n• Q-CTRL & unicorn\n\n#kitlefonlama #girişim #yatırım');
  assert.equal(igMetni('bulten', 'ogle', '<article><p>boş</p></article>'), null);
});

// Fake Graph API: each step ('media' | 'status' | 'publish') takes its next planned error, then succeeds.
function sahteGraph(hatalar) {
  const cagrilar = [];
  const graph = async (_kok, yol, alanlar) => {
    const adim = yol.endsWith('/media_publish') ? 'publish' : yol.endsWith('/media') ? 'media' : 'status';
    cagrilar.push({ adim, alanlar });
    const e = hatalar[adim]?.shift();
    if (e) throw e;
    return adim === 'status' ? { status_code: 'FINISHED' } : { id: `${adim}-${cagrilar.length}` };
  };
  return { graph, cagrilar, say: (adim) => cagrilar.filter((c) => c.adim === adim).length };
}
const ret = (m) => Object.assign(new Error(`Graph 400: ${m}`), { durum: 400 });
const gonder = (s) => yayimlaDayanikli('k', '1', 't', 'https://x.test/a.png', { media_type: 'STORIES' }, { graph: s.graph, bekle: async () => {} });

test('yayimlaDayanikli: görsel reddedilirse yeni adresle yeniden dener, bir kez yayımlar', async () => {
  const s = sahteGraph({ media: [ret('Only photo or video can be accepted as media type.')] });
  assert.match(await gonder(s), /^publish-/);
  assert.equal(s.say('media'), 2);
  assert.equal(s.say('publish'), 1);
  const adres = s.cagrilar.filter((c) => c.adim === 'media').map((c) => c.alanlar.image_url);
  assert.notEqual(adres[0], adres[1]);
});

test('yayimlaDayanikli: "Media ID is not available" reddinde yeni kapla yeniden dener', async () => {
  const s = sahteGraph({ publish: [ret('Media ID is not available')] });
  await gonder(s);
  assert.equal(s.say('media'), 2);
});

test('yayimlaDayanikli: yayımlama yanıtı belirsizse (zaman aşımı, 5xx) ikinci kez göndermez', async () => {
  for (const e of [new Error('timeout'), Object.assign(new Error('Graph 500: x'), { durum: 500 })]) {
    const s = sahteGraph({ publish: [e] });
    await assert.rejects(gonder(s));
    assert.equal(s.say('publish'), 1);
    assert.equal(s.say('media'), 1);
  }
});

test('yayimlaDayanikli: sürekli redde sınırlı dener ve hatayı bildirir', async () => {
  const s = sahteGraph({ media: Array.from({ length: 9 }, () => ret('x')) });
  await assert.rejects(gonder(s), /Graph 400/);
  assert.equal(s.say('media'), DENEME);
});
