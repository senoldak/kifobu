import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baglanamadi, belirsizBildir, gonderiKaydi } from './bulten-paylasim-kaydi.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Yenileme token'ı varsa her çalışmada taze token alınır (linkedin-erisim.mjs).
const { linkedinErisim } = await import('./linkedin-erisim.mjs');
const accessToken = await linkedinErisim(process.env);
// Öncelik Şirket Sayfası (organization), yoksa profil (person)
const authorUrn = process.env.LINKEDIN_ORGANIZATION_URN || process.env.LINKEDIN_PERSON_URN;

if (!accessToken || !authorUrn) {
  console.log('[LINKEDIN] LINKEDIN_ACCESS_TOKEN veya LINKEDIN_ORGANIZATION_URN tanımlı değil, LinkedIn paylaşımı atlandı.');
  process.exit(0);
}

const distGorsel = path.join(rootDir, 'dist-bulten', 'bulten-post.png');
const publicGorsel = path.join(rootDir, 'public', 'bulten-post.png');
const gorselPath = fs.existsSync(distGorsel) ? distGorsel : publicGorsel;
const metinPath = path.join(rootDir, 'dist-bulten', 'bulten-metin.txt');

if (!fs.existsSync(gorselPath)) {
  console.error(`[LINKEDIN] HATA: Gönderilecek görsel bulunamadı: ${gorselPath}`);
  process.exit(1);
}

let caption = '';
if (fs.existsSync(metinPath)) {
  caption = fs.readFileSync(metinPath, 'utf8').trim();
} else {
  const { BULTEN } = await import('../src/data/bulten.ts');
  caption = `🌻 Kitle Fonlama Ekosisteminde Bugün \n\n🗓 ${BULTEN.tarih} / ${BULTEN.sayi}\n\nBugünkü bültende:\n• Yatırım turlarından öne çıkan detaylar\n• Girişimlerden güncel gelişmeler\n• Kitle fonlama ekosisteminden istatistikler ve analizler\n\n🔗 https://kifobu.com/gunluk-bulten/\n\n#kitlefonlama #crowdfunding #girişim #startup #yatırım`;
}

// Bağlantı: o günün sayfası canlıysa ona, değilse genel bülten sayfasına; kanala özgü UTM ile.
const { istanbulGunu } = await import("../src/lib/gunler.ts");
const { bultenBaglantisi, metinBaglantisiniDegistir } = await import("../src/lib/paylasim.ts");
const baglanti = await bultenBaglantisi("linkedin", istanbulGunu(new Date()));
console.log(`[LINKEDIN] Bağlantı: ${baglanti.gunSayfasi ? "günün bülten sayfası" : "genel bülten sayfası (günün sayfası canlıda yok)"}`);
caption = metinBaglantisiniDegistir(caption, baglanti.url);

function scrubSecrets(val: any): any {
  if (typeof val === 'string') {
    let s = val;
    if (accessToken) s = s.replaceAll(accessToken, '[REDACTED_ACCESS_TOKEN]');
    return s;
  }
  if (val && typeof val === 'object') {
    try {
      const str = JSON.stringify(val);
      const scrubbed = accessToken ? str.replaceAll(accessToken, '[REDACTED_ACCESS_TOKEN]') : str;
      return JSON.parse(scrubbed);
    } catch {
      return '[OBJECT]';
    }
  }
  return val;
}

async function gorselYukle(): Promise<string | null> {
  // 1. Görsel yükleme kaydı başlat (Register Upload)
  const registerUrl = 'https://api.linkedin.com/v2/assets?action=registerUpload';
  const registerPayload = {
    registerUploadRequest: {
      recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
      owner: authorUrn,
      serviceRelationships: [
        {
          relationshipType: 'OWNER',
          identifier: 'urn:li:userGeneratedContent',
        },
      ],
    },
  };

  const regRes = await fetch(registerUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(registerPayload),
    signal: AbortSignal.timeout(30_000),
  });

  const regData = (await regRes.json()) as any;
  if (!regRes.ok || !regData?.value) {
    console.error('[LINKEDIN] Görsel register hatası:', scrubSecrets(regData));
    return null;
  }

  const uploadUrl = regData.value.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']?.uploadUrl;
  const assetUrn = regData.value.asset;

  if (!uploadUrl || !assetUrn) {
    console.error('[LINKEDIN] Yanıtta uploadUrl veya asset bulunamadı.');
    return null;
  }

  // Güvenlik: Upload URL protokol kontrolü
  try {
    const parsedUpUrl = new URL(uploadUrl);
    if (parsedUpUrl.protocol !== 'https:') {
      console.error('[LINKEDIN] Güvensiz upload URL protokolü:', parsedUpUrl.protocol);
      return null;
    }
  } catch {
    console.error('[LINKEDIN] Geçersiz upload URL formatı.');
    return null;
  }

  // 2. Görsel dosyasını yükle
  const fileBuffer = fs.readFileSync(gorselPath);
  const upRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'image/png',
    },
    body: fileBuffer,
    signal: AbortSignal.timeout(60_000),
  });

  if (!upRes.ok) {
    console.error('[LINKEDIN] Görsel yükleme binary hatası status:', upRes.status);
    return null;
  }

  return assetUrn;
}

const kayit = gonderiKaydi('linkedin');

/** Yanıt kaybolduysa gönderi çıkmış olabilir: gitti sayılır (yeniden denemede atlanır), iş kırmızı biter. */
async function belirsizBitir(neden: string): Promise<never> {
  kayit.isaretle('post');
  console.error('[LINKEDIN] Paylaşım belirsiz (gönderi çıkmış olabilir, yinelenmeyecek):', scrubSecrets(neden));
  await belirsizBildir('LinkedIn');
  process.exit(1);
}

async function paylas() {
  if (kayit.gitti('post')) {
    console.log('[LINKEDIN] Bugün zaten gitti, atlandı.');
    return;
  }
  console.log('[LINKEDIN] Bülten post görseli LinkedIn yüklemesi başlatılıyor...');

  const assetUrn = await gorselYukle();
  if (!assetUrn) {
    console.error('[LINKEDIN] Görsel URN alınamadı, paylaşım iptal edildi.');
    process.exit(1);
  }

  console.log(`[LINKEDIN] Görsel yüklendi (${assetUrn}), gönderi paylaşılıyor...`);

  // UGC Post paylaşımı
  const ugcUrl = 'https://api.linkedin.com/v2/ugcPosts';
  const ugcPayload = {
    author: authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: {
          text: caption,
        },
        shareMediaCategory: 'IMAGE',
        media: [
          {
            status: 'READY',
            description: {
              text: 'Kifobu Günlük Kitle Fonlama Bülteni',
            },
            media: assetUrn,
            title: {
              text: 'Günlük Kitle Fonlama Bülteni',
            },
          },
        ],
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  };

  let shareRes: Response;
  let shareData: any;
  try {
    shareRes = await fetch(ugcUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(ugcPayload),
      signal: AbortSignal.timeout(30_000),
    });
    shareData = await shareRes.json().catch(() => ({})); // gövde okunamazsa karar durum kodunda
  } catch (err: any) {
    if (baglanamadi(err)) throw err;
    return belirsizBitir(err?.message || String(err));
  }

  if (shareRes.status >= 500) return belirsizBitir(`HTTP ${shareRes.status}`);
  if (!shareRes.ok) {
    console.error('[LINKEDIN] Paylaşım hatası:', scrubSecrets(shareData));
    process.exit(1);
  }

  console.log('[LINKEDIN] ✓ Bülten post görseli ve metni LinkedIn\'de başarıyla paylaşıldı! ID:', shareData.id);
}

paylas().catch((e) => {
  console.error('[LINKEDIN] Beklenmeyen hata:', scrubSecrets(e?.message || String(e)));
  process.exit(1);
});
