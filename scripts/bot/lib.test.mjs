import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { haberYaz, guvenli } from './lib.mjs';
import { TASLAK_SEMASI } from './yazar.mjs';

test('TASLAK_SEMASI why_matters ve key_points alanlarını içerir', () => {
  assert.ok(TASLAK_SEMASI.properties.why_matters);
  assert.equal(TASLAK_SEMASI.properties.why_matters.type, 'string');
  assert.ok(TASLAK_SEMASI.properties.key_points);
  assert.equal(TASLAK_SEMASI.properties.key_points.type, 'array');
  assert.equal(TASLAK_SEMASI.properties.key_points.maxItems, 3);
});

test('haberYaz why_matters ve key_points frontmatter\'a yazar', async () => {
  const rot = await mkdtemp(path.join(os.tmpdir(), 'kifobu-'));
  const h = {
    title: 'Yeni Girişim Tohum Yatırım Aldı',
    description: 'Yapay zekâ girişimi 1 milyon dolar yatırım aldı.',
    body: 'Girişim yatırım alarak büyümeyi hedefliyor.',
    category: 'yatirimlar',
    date: '2026-10-14T10:00:00+03:00',
    why_matters: 'Ekosistemde yerli yapay zekâ yatırımlarının artışı açısından kritik bir gösterge.',
    key_points: ['1 milyon dolar tohum yatırım', '3 yeni yatırımcı katıldı'],
  };
  const slug = await haberYaz(rot, h);
  const md = await readFile(path.join(rot, 'src/content/haberler', slug, 'index.md'), 'utf8');
  assert.match(md, /why_matters: "Ekosistemde yerli yapay zekâ/);
  assert.match(md, /key_points:\n  - "1 milyon dolar tohum yatırım"\n  - "3 yeni yatırımcı katıldı"/);
});

test('haberYaz gövdedeki HTML etiketlerini ve yorumlarını atar, Markdown ve metni korur', async () => {
  const rot = await mkdtemp(path.join(os.tmpdir(), 'kifobu-'));
  const body = [
    'Girişim <b>2 milyon dolar</b> topladı.<script>alert(1)</script>',
    '<a href="https://haber.example.com" onclick="x()">tıkla</a> <!-- gizli -->',
    '<div class="kutu">',
    'Oran 3 < 5 ve 7 > 2; ayrıntı için [rapor](https://www.spk.gov.tr/).',
    '</div><br/> <!-- kapanmamış',
  ].join('\n');
  const slug = await haberYaz(rot, { title: 'Etiketli', description: 'x', body, category: 'yatirimlar', date: '2026-10-14T10:00:00+03:00' });
  const md = await readFile(path.join(rot, 'src/content/haberler', slug, 'index.md'), 'utf8');
  const metin = md.split('---').slice(2).join('---');
  assert.doesNotMatch(metin, /<\/?(b|a|script|div|br)\b/i);
  assert.doesNotMatch(metin, /<!--|onclick|gizli|kapanmamış|alert/);
  assert.match(metin, /2 milyon dolar/);
  assert.match(metin, /tıkla/);
  assert.match(metin, /3 < 5 ve 7 > 2/);
  assert.match(metin, /\[rapor\]\(https:\/\/www\.spk\.gov\.tr\/\)/);
});

test('guvenli: iç içe etiket ve başvuru bağlantıları ham HTML ya da https dışı adres bırakmaz', () => {
  for (const girdi of [
    '<<b>meta http-equiv="refresh" content="0;url=https://haber.example.com">',
    "<<b>a href='https://haber.example.com/'>x<</b>/a>",
    '<!DOCTYPE x> <?php ?>',
  ]) {
    assert.doesNotMatch(guvenli(girdi), /<[a-z0-9_/!?-]/i, girdi);
  }
  assert.equal(guvenli('3 < 5'), '3 < 5');
  assert.equal(guvenli('[a [b](javascript:x)](javascript:y)'), 'a b');
  assert.doesNotMatch(guvenli('[x][r]\n\n[r]: javascript:alert(1)'), /javascript/);
});

test('haberYaz tek blok gövdeyi paragraflara böler, sözcüklere dokunmaz', async () => {
  const rot = await mkdtemp(path.join(os.tmpdir(), 'kifobu-'));
  const body = Array.from({ length: 10 }, (_, i) => `Girişim ${i + 1}. turda yatırımcılarla anlaştığını ve ürününü yeni pazarlara taşıyacağını açıkladı.`).join(' ');
  const slug = await haberYaz(rot, { title: 'Tek blok sınaması', description: 'Özet.', body, category: 'yatirimlar', date: '2026-11-26T10:00:00+03:00' });
  const md = await readFile(path.join(rot, 'src/content/haberler', slug, 'index.md'), 'utf8');
  const yazilan = md.split(/^---$/m)[2].trim();
  assert.ok(yazilan.split('\n\n').length >= 2);
  assert.equal(yazilan.replace(/\s+/g, ' '), body);
});

test('haberYaz bozuk why_matters alanını yazmaz', async () => {
  const rot = await mkdtemp(path.join(os.tmpdir(), 'kifobu-'));
  const slug = await haberYaz(rot, { title: 'Alan sınaması', description: 'Özet.', body: 'Gövde.', category: 'yatirimlar', date: '2026-11-26T10:00:00+03:00',
    why_matters: 'Girişimin büyümesini hızlandırıyor.\\n\\nKey Points:\\n- kaçak' });
  const md = await readFile(path.join(rot, 'src/content/haberler', slug, 'index.md'), 'utf8');
  assert.doesNotMatch(md, /why_matters:/);
  assert.doesNotMatch(md, /Key Points/);
});

test('haberYaz "Her Kelimesi Büyük" başlığı cümle düzenine indirir, özel adları korur', async () => {
  const rot = await mkdtemp(path.join(os.tmpdir(), 'kifobu-baslik-'));
  const body = 'Berlin merkezli Lumen Robotics, Seri A turunda yatırım aldı. Şirket fonları üretim kapasitesini artırmak için kullanacak.';
  const slug = await haberYaz(rot, { title: 'Lumen Robotics Seri A Turunda Yeni Yatırım Aldı', description: 'Lumen Robotics yatırım aldı.', body, category: 'yatirimlar', date: '2026-12-09T10:00:00+03:00' });
  const md = await readFile(path.join(rot, 'src/content/haberler', slug, 'index.md'), 'utf8');
  assert.match(md, /^title: "Lumen Robotics Seri A turunda yeni yatırım aldı"$/m);
});
