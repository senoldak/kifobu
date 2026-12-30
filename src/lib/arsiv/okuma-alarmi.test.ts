import { test } from 'node:test';
import assert from 'node:assert/strict';
import { okumaAlarmlari } from './okuma-alarmi.ts';

test('okumaAlarmlari: yalnız bütün kampanyaları okunamayan platform hata verir, okunan platform düzeldi sayılır', () => {
  const r = okumaAlarmlari([
    { platform: 'a', hata: 'HTTP 500' },
    { platform: 'a', hata: null },
    { platform: 'b', hata: 'HTTP 403' },
    { platform: 'b', hata: 'zaman aşımı' },
  ]);
  assert.deepEqual(r.map((x) => x.ad), ['bulten-a', 'bulten-b']);
  assert.equal(r[0].hata, null);
  assert.match(r[1].hata!, /^b: 2 kampanyanın hiçbiri okunamadı.*HTTP 403$/);
  assert.deepEqual(okumaAlarmlari([]), []);
});
