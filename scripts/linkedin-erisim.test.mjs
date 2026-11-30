import assert from 'node:assert/strict';
import test from 'node:test';
import { linkedinErisim } from './linkedin-erisim.mjs';

const yanit = (ok, govde) => async (url, istek) => {
  yanit.son = { url, govde: String(istek.body) };
  return { ok, status: ok ? 200 : 400, json: async () => govde };
};

test('yenileme bilgisi yoksa eski token döner, istek atılmaz', async () => {
  let cagri = 0;
  const f = async () => (cagri++, {});
  assert.equal(await linkedinErisim({ LINKEDIN_ACCESS_TOKEN: 'eski' }, f), 'eski');
  assert.equal(await linkedinErisim({}, f), null);
  assert.equal(cagri, 0);
});

test('yenileme token\'ıyla taze token alınır', async () => {
  const t = await linkedinErisim({ LINKEDIN_ACCESS_TOKEN: 'eski', LINKEDIN_REFRESH_TOKEN: 'yt', LINKEDIN_CLIENT_SECRET: 's' }, yanit(true, { access_token: 'yeni' }));
  assert.equal(t, 'yeni');
  assert.match(yanit.son.url, /oauth\/v2\/accessToken$/);
  assert.match(yanit.son.govde, /grant_type=refresh_token/);
  assert.match(yanit.son.govde, /refresh_token=yt/);
});

test('yenileme düşerse eski token kullanılır', async () => {
  const t = await linkedinErisim({ LINKEDIN_ACCESS_TOKEN: 'eski', LINKEDIN_REFRESH_TOKEN: 'yt', LINKEDIN_CLIENT_SECRET: 's' }, yanit(false, { error: 'invalid_grant' }));
  assert.equal(t, 'eski');
});

test('yenileme düşer ve eski token yoksa hata verir', async () => {
  await assert.rejects(
    linkedinErisim({ LINKEDIN_REFRESH_TOKEN: 'yt', LINKEDIN_CLIENT_SECRET: 's' }, yanit(false, { error: 'invalid_grant' })),
    /token yenilenemedi: invalid_grant/,
  );
});
