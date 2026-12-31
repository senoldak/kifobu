import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { KANALLAR, paketOku } from './haber-paylas.mjs';

test('the package is read whole and bad input is refused before sending', (t) => {
  const kok = mkdtempSync(path.join(tmpdir(), 'paylas-'));
  t.after(() => rmSync(kok, { recursive: true, force: true }));
  const m = path.join(kok, 'paylasim', 'x');
  const g = path.join(kok, 'public', 'paylasim', 'x');
  mkdirSync(m, { recursive: true });
  mkdirSync(g, { recursive: true });
  for (const ad of ['telegram', 'linkedin', 'instagram']) writeFileSync(path.join(m, `${ad}.txt`), `${ad} metni\n`);
  for (const ad of ['telegram', 'post', 'story']) writeFileSync(path.join(g, `${ad}.png`), ad);

  assert.deepEqual(paketOku('x', 'telegram, hikaye', kok).map((p) => [p.kanal, p.metin, String(p.gorsel)]), [['telegram', 'telegram metni', 'telegram'], ['hikaye', '', 'story']]);
  assert.equal(paketOku('x', Object.keys(KANALLAR).join(), kok).length, 4);
  for (const [ad, k] of [['../x', 'telegram'], ['x', ''], ['x', 'telegram,telegram'], ['x', 'facebook'], ['x', 'constructor'], ['yok', 'telegram']]) assert.throws(() => paketOku(ad, k, kok));
  writeFileSync(path.join(m, 'telegram.txt'), 'a'.repeat(KANALLAR.telegram.sinir + 1));
  assert.throws(() => paketOku('x', 'telegram', kok), /sınır/);
});
