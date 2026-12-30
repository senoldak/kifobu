// LinkedIn erişim token'ı. Yenileme token'ı ve uygulama sırrı varsa her çalışmada LinkedIn'den taze token alınır
// (mecmua-saat Worker'ı da bültenleri böyle gönderir: mecmua/saat/src/linkedin.js). Yoksa ya da yenileme düşerse
// LINKEDIN_ACCESS_TOKEN kullanılır; o token 2 ayda bir düştüğü için kapanış eskiden 12 Ocak 2027'de duracaktı.
// Kurulum: mecmua/scripts/linkedin-token-kur.mjs iki gizliyi kifobu reposuna da yazar.
export const LINKEDIN_CLIENT_ID = '78sb3je1t9ji69';

export async function linkedinErisim(env, fetchFn = fetch) {
  const eski = String(env.LINKEDIN_ACCESS_TOKEN ?? '').trim() || null;
  const yenileme = String(env.LINKEDIN_REFRESH_TOKEN ?? '').trim();
  const sir = String(env.LINKEDIN_CLIENT_SECRET ?? '').trim();
  if (!yenileme || !sir) return eski;
  try {
    const res = await fetchFn('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: yenileme, client_id: LINKEDIN_CLIENT_ID, client_secret: sir }),
      signal: AbortSignal.timeout(20_000),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.access_token) throw new Error(`${j.error ?? res.status} ${j.error_description ?? ''}`.trim());
    // Actions günlüğünde yeni token görünmesin.
    if (env.GITHUB_ACTIONS) console.log(`::add-mask::${j.access_token}`);
    return j.access_token;
  } catch (e) {
    if (!eski) throw new Error(`LinkedIn token yenilenemedi: ${e.message}`);
    console.log(`::warning::LinkedIn token yenilenemedi (${e.message}); LINKEDIN_ACCESS_TOKEN ile devam ediliyor.`);
    return eski;
  }
}
