// Shares one prepared news package on the chosen channels (workflow haber-paylas.yml, started by hand).
// Package: paylasim/<ad>/{telegram,linkedin,instagram}.txt and public/paylasim/<ad>/{telegram,post,story}.png.
// Usage: node scripts/haber-paylas.mjs <ad> <telegram,linkedin,instagram,hikaye> [--dene]
// --dene checks the package and sends nothing. A publish request whose answer is lost is never repeated.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { yayimlaDayanikli } from './instagram-paylas.mjs';
import { linkedinErisim } from './linkedin-erisim.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const KANALLAR = {
  telegram: { metin: 'telegram', gorsel: 'telegram', sinir: 1024 },
  linkedin: { metin: 'linkedin', gorsel: 'post', sinir: 3000 },
  instagram: { metin: 'instagram', gorsel: 'post', sinir: 2200 },
  hikaye: { gorsel: 'story' },
};

/** Reads and checks everything before the first send, so a bad package never goes out on half of the channels. */
export function paketOku(ad, kanallar, kok = KOK) {
  if (!/^[a-z0-9-]+$/.test(ad ?? '')) throw new Error('geçersiz paket adı');
  const liste = String(kanallar ?? '').split(',').map((k) => k.trim()).filter(Boolean);
  if (!liste.length) throw new Error('kanal seçilmedi');
  if (new Set(liste).size !== liste.length) throw new Error('aynı kanal iki kez yazıldı');
  return liste.map((kanal) => {
    if (!Object.hasOwn(KANALLAR, kanal)) throw new Error(`bilinmeyen kanal: ${kanal}`);
    const k = KANALLAR[kanal];
    const metin = k.metin ? readFileSync(path.join(kok, 'paylasim', ad, `${k.metin}.txt`), 'utf8').trim() : '';
    if (k.metin && !metin) throw new Error(`${kanal}: metin boş`);
    if (metin.length > (k.sinir ?? 0)) throw new Error(`${kanal}: metin ${metin.length} karakter, sınır ${k.sinir}`);
    const gorsel = readFileSync(path.join(kok, 'public', 'paylasim', ad, `${k.gorsel}.png`));
    return { kanal, metin, gorsel, adres: `https://kifobu.com/paylasim/${ad}/${k.gorsel}.png` };
  });
}

async function istek(url, secenek) {
  const res = await fetch(url, { ...secenek, signal: AbortSignal.timeout(60_000) });
  const veri = await res.json().catch(() => ({}));
  if (!res.ok || veri.ok === false) throw new Error(`HTTP ${res.status}: ${veri.description ?? veri.message ?? ''}`);
  return veri;
}

// Only the site's own channel (the first target); the other targets belong to other groups.
async function telegram({ metin, gorsel }, env) {
  const form = new FormData();
  form.append('chat_id', env.TELEGRAM_CHAT_ID.split(',')[0].split(':')[0].trim());
  form.append('photo', new Blob([gorsel], { type: 'image/png' }), 'kifobu.png');
  form.append('caption', metin);
  const v = await istek(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: 'POST', body: form });
  return `https://t.me/${v.result.chat.username}/${v.result.message_id}`;
}

async function linkedin({ metin, gorsel }, env) {
  const token = await linkedinErisim(env);
  const author = env.LINKEDIN_ORGANIZATION_URN;
  if (!token || !author) throw new Error('LinkedIn bilgileri eksik');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Restli-Protocol-Version': '2.0.0' };
  const kayit = await istek('https://api.linkedin.com/v2/assets?action=registerUpload', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
        owner: author,
        serviceRelationships: [{ relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' }],
      },
    }),
  });
  const { asset, uploadMechanism } = kayit.value;
  const { uploadUrl } = uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'];
  await istek(uploadUrl, { method: 'PUT', headers: { Authorization: headers.Authorization, 'Content-Type': 'image/png' }, body: gorsel });
  const v = await istek('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      author,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text: metin },
          shareMediaCategory: 'IMAGE',
          media: [{ status: 'READY', media: asset }],
        },
      },
      visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
    }),
  });
  return `https://www.linkedin.com/feed/update/${v.id}/`;
}

const meta = (alanlar) => ({ adres }, env) =>
  yayimlaDayanikli('https://graph.facebook.com', env.INSTAGRAM_USER_ID, env.META_TOKEN, adres, alanlar);
const GONDER = {
  telegram,
  linkedin,
  instagram: (p, env) => meta({ caption: p.metin })(p, env),
  hikaye: meta({ media_type: 'STORIES' }),
};

/** Meta fetches the images from the site, so they must be live and identical before anything is sent. */
async function gorselYayinda({ adres, gorsel }) {
  const res = await fetch(`${adres}?v=${Date.now()}`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return Boolean(res?.ok) && gorsel.equals(Buffer.from(await res.arrayBuffer()));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [ad, kanallar, dene] = process.argv.slice(2);
  const paket = paketOku(ad, kanallar);
  for (const p of paket) console.log(`${p.kanal}: ${p.metin.length} karakter, görsel ${p.gorsel.length} bayt`);
  if (dene === '--dene') process.exit(0);
  for (const p of paket) if (!(await gorselYayinda(p))) throw new Error(`${p.adres} yayında değil; hiçbir şey gönderilmedi`);
  const gizli = ['TELEGRAM_BOT_TOKEN', 'META_TOKEN'].map((k) => process.env[k]).filter(Boolean);
  for (const p of paket) {
    try {
      console.log(`${p.kanal} gönderildi: ${await GONDER[p.kanal](p, process.env)}`);
    } catch (e) {
      process.exitCode = 1;
      console.error(`::error::${p.kanal} gönderilemedi ya da yanıtı kayboldu, yinelemeden önce hesaba bak: ${gizli.reduce((m, t) => m.replaceAll(t, '***'), String(e.message))}`);
    }
  }
}
