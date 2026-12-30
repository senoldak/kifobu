// Kapanış bülteninin hangi kanala bugün gittiğini tutar. Paylaşım adımında bir kanal düşerse iş kırmızı biter ve
// mecmua-saat bütün kapanışı yeniden başlatır; bu kayıt olmadan başarılı kanallar (Telegram, Meta) ikinci kez giderdi
// (22 Ekim: LinkedIn 401 yüzünden Telegram'a iki kapanış gitti). Kayıt yalnız bugünün kanallarını tutar.
// Kanalın tek tek gönderileri de tutulur ("meta:Facebook post", "telegram:1"): biri düşünce yeniden denemede yalnız o gider.
// Kullanım: node scripts/bulten-paylasim-kaydi.mjs gonderildi <kanal>   (bugün gittiyse 0, gitmediyse 1 ile çıkar)
//           node scripts/bulten-paylasim-kaydi.mjs isaretle <kanal>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const KAYIT = fileURLToPath(new URL('../src/data/bulten-paylasim.json', import.meta.url));

export const gonderildiMi = (kayit, gun, kanal) => kayit.gun === gun && (kayit.kanallar ?? []).includes(kanal);

export function isaretle(kayit, gun, kanal) {
  const kanallar = kayit.gun === gun ? (kayit.kanallar ?? []) : [];
  return { gun, kanallar: kanallar.includes(kanal) ? kanallar : [...kanallar, kanal] };
}

export function kaydiOku(dosya = KAYIT) {
  try {
    return JSON.parse(readFileSync(dosya, 'utf8'));
  } catch {
    return {};
  }
}

export const kaydiYaz = (dosya, kayit) => writeFileSync(dosya, JSON.stringify(kayit, null, 2) + '\n');

// Bağlantı hiç kurulamadıysa istek karşıya ulaşmamıştır; yayın isteği yalnız o zaman güvenle yinelenir.
const BAGLANTI_YOK = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT']);
export const baglanamadi = (e) => BAGLANTI_YOK.has(e?.cause?.code);

/**
 * Kanalın tek tek gönderileri. Yalnız kapanış işinde (BULTEN_KAYIT=1) çalışır; elle gönderimde kayıt okunmaz, yazılmaz.
 * Yanıtı kaybolan gönderi de gitti sayılır: çıkmış olabilir, kayıp gönderi çift gönderiden iyidir.
 */
export function gonderiKaydi(kanal, { etkin = process.env.BULTEN_KAYIT === '1', dosya = KAYIT } = {}) {
  return {
    gitti: (ad) => etkin && gonderildiMi(kaydiOku(dosya), istanbulGunu(), `${kanal}:${ad}`),
    isaretle: (ad) => { if (etkin) kaydiYaz(dosya, isaretle(kaydiOku(dosya), istanbulGunu(), `${kanal}:${ad}`)); },
  };
}

/** Yanıtı kaybolan gönderi Redaksjon Telegram grubuna yazılır; bildirim düşerse iş sürer. */
export async function belirsizBildir(ad, { MOTOR_URL, MOTOR_ANAHTARI } = process.env) {
  if (!MOTOR_URL || !MOTOR_ANAHTARI) return;
  try {
    const r = await fetch(`${MOTOR_URL.replace(/\/+$/, '')}/motor/kifobu/bildirim`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${MOTOR_ANAHTARI}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ metin: `Bülten paylaşımı belirsiz: ${ad}. Yanıt gelmedi, gönderi çıkmış olabilir; yinelenmeyecek. Hesaba bak, yoksa elle gönder.` }),
      signal: AbortSignal.timeout(20_000),
    });
    console.log(`Belirsiz gönderi bildirimi: HTTP ${r.status}`);
  } catch {
    console.log('Belirsiz gönderi bildirimi yollanamadı.');
  }
}

const istanbulGunu = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [komut, kanal] = process.argv.slice(2);
  if (!kanal || !['gonderildi', 'isaretle'].includes(komut)) {
    console.error('Kullanım: bulten-paylasim-kaydi.mjs gonderildi|isaretle <kanal>');
    process.exit(2);
  }
  const gun = istanbulGunu();
  if (komut === 'gonderildi') process.exit(gonderildiMi(kaydiOku(), gun, kanal) ? 0 : 1);
  kaydiYaz(KAYIT, isaretle(kaydiOku(), gun, kanal));
}
