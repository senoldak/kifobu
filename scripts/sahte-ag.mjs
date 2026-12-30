// Bülten gönderim testlerinin sahte ağı (node --import ile yüklenir). SAHTE_AG: { kurallar: [{ yol, hata?: 'zaman-asimi' |
// 'baglanti' | 'html', durum?, govde?, kez? }] }. Kuruluma ulaşan her istek IZ dosyasına yazılır; gerçek ağa istek
// çıkmaz, beklemeler anında biter.
import { appendFileSync, readFileSync } from 'node:fs';

const bekleme = globalThis.setTimeout;
globalThis.setTimeout = (f, _ms, ...a) => bekleme(f, 0, ...a);

const { kurallar } = JSON.parse(readFileSync(process.env.SAHTE_AG, 'utf8'));
const yanit = (govde, status = 200) => new Response(typeof govde === 'string' ? govde : JSON.stringify(govde), { status });
let no = 0;
globalThis.fetch = async (url, secenek = {}) => {
  const u = new URL(url);
  // Sitedeki görsel, bu çalışmanın ürettiği dosyadır.
  if (u.hostname === 'kifobu.com') return secenek.method === 'HEAD' ? yanit('') : new Response(readFileSync(`public${u.pathname}`));
  const govde = secenek.body instanceof URLSearchParams || secenek.body instanceof FormData ? Object.fromEntries([...secenek.body].filter(([, v]) => typeof v === 'string')) : u.pathname.startsWith('/motor/') ? JSON.parse(secenek.body) : {};
  delete govde.access_token;
  const im = `${secenek.method ?? 'GET'} ${u.hostname}${u.pathname.replace(/\/bot[^/]+/, '')} ${JSON.stringify(govde)}`;
  const k = kurallar.find((x) => im.includes(x.yol) && (x.kez ?? Infinity) > 0);
  if (k) k.kez = (k.kez ?? Infinity) - 1;
  if (k?.hata === 'baglanti') throw Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error('connect'), { code: 'UND_ERR_CONNECT_TIMEOUT' }) });
  appendFileSync(process.env.IZ, `${im}\n`);
  if (k?.hata === 'zaman-asimi') throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  if (k?.hata === 'html') return yanit('<html>502</html>', 502);
  if (k) return yanit(k.govde, k.durum);
  if (u.searchParams.get('fields') === 'status_code') return yanit({ status_code: 'FINISHED' });
  if (u.searchParams.get('fields') === 'access_token') return yanit({ access_token: 'SAYFA-GIZLI' });
  if (u.search.includes('registerUpload')) return yanit({ value: { asset: 'urn:a', uploadMechanism: { 'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': { uploadUrl: 'https://yukle.example/x' } } } });
  return yanit({ ok: true, id: `id-${++no}` });
};
