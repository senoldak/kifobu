// Bültenler (Türkiye saati): sabah 10:00, öğle 14:00 (18:00'de tablolu kapanış var; akşam ve gece yalnız elle): son bültenden bu yana yayına giren
// haberleri tek yazıda toplar ve "Günlük Bülten" kategorisine yazar. Yalnız sitede durur; Telegram'a günde bir kez Günün Özeti gider (gunun-ozeti.yml).
// Kapakta saat yazmaz. Başlık ve slug tarihi taşır ("Sabah Bülteni — 15 Ekim 2026", sabah-bulteni-15-ekim-2026):
// tarihsiz başlıklar her gün aynı olduğu için arama sonuçlarında ve listelerde birbirinden ayrılmıyordu (2026-10-15).
// Kullanım: node scripts/bot/ozet-bulten.mjs [sabah|ogle|aksam|gece]  (verilmezse Türkiye saatinden seçilir)
import path from 'node:path';
import { readFile, writeFile, readdir, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { onyuzMaddesiYayinda } from '../../src/lib/yayinda.mjs';
import { standartDenetle, standartOzeti, yayinDurduMu } from './standart.mjs';

const HER = path.dirname(fileURLToPath(import.meta.url));
const HABERLER = path.resolve(HER, '../../src/content/haberler');
const KATEGORI = 'gunluk-bulten';
const AZAMI_YAS_MS = 24 * 3600e3;
const EN_AZ = 1;

export const DONEMLER = { sabah: 'Sabah', ogle: 'Öğle', aksam: 'Akşam', gece: 'Gece' };

export function donemSec(simdi) {
  const saat = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', hourCycle: 'h23' }).format(simdi));
  if (saat >= 5 && saat < 11) return 'sabah';
  if (saat >= 11 && saat < 16) return 'ogle';
  if (saat >= 16 && saat < 21) return 'aksam';
  return 'gece';
}

// Basit ön bilgi okuyucu: yalnız bu betiğin ihtiyaç duyduğu düz alanlar.
function onBilgi(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const d = {};
  for (const satir of m[1].split(/\r?\n/)) {
    const i = satir.indexOf(':');
    if (i < 1 || /^\s/.test(satir)) continue;
    let v = satir.slice(i + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) {
      try {
        v = JSON.parse(v);
      } catch {
        v = v.slice(1, -1);
      }
    }
    d[satir.slice(0, i).trim()] = v;
  }
  return d;
}

const tirnak = (s) => JSON.stringify(s);
/** "Sabah Bülteni — 15 Ekim 2026" */
export const bultenBasligi = (ad, gun) => `${ad} Bülteni — ${gun}`;
const mdMetin = (s) => s.replace(/([\[\]])/g, '\\$1');

export function bultenYaz({ donem, simdi, haberler }) {
  const ad = DONEMLER[donem];
  const gun = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' }).format(simdi);
  const gunSlug = gun.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/\s+/g, '-');
  const slug = `${donem}-bulteni-${gunSlug}`;
  const basliklar = haberler.slice(0, 3).map((h) => h.title);
  const description = `${ad} bülteninde ${haberler.length} haber: ${basliklar.join('; ')}${haberler.length > 3 ? ' ve diğerleri' : ''}.`;
  const govde = haberler.map((h) => `- [${mdMetin(h.title)}](/haber/${h.slug}/)`).join('\n');
  const md = `---
title: ${tirnak(bultenBasligi(ad, gun))}
description: ${tirnak(description)}
date: ${simdi.toISOString()}
category: ${KATEGORI}
coverAlt: ${tirnak(`kifobu ${ad.toLocaleLowerCase('tr-TR')} bülteni`)}
uretim: yapay-zeka
---

Son bültenden bu yana kifobu'da yayımlanan haberler:

${govde}
`;
  return { slug, md };
}

async function var_(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

export async function calistir({ simdi = new Date(), donem = donemSec(simdi), kok = HABERLER } = {}) {
  if (!DONEMLER[donem]) throw new Error(`Geçersiz dönem: ${donem}`);
  const tumu = [];
  for (const k of await readdir(kok, { withFileTypes: true })) {
    if (!k.isDirectory()) continue;
    const dosya = path.join(kok, k.name, 'index.md');
    if (!(await var_(dosya))) continue;
    const metin = await readFile(dosya, 'utf8');
    // Taslak ve tarihi gelmemiş (planlanmış) yazı ne bültene girer ne de "son bülten" sayılır.
    if (!onyuzMaddesiYayinda(metin, simdi.getTime())) continue;
    const d = onBilgi(metin);
    if (!d) continue;
    tumu.push({ slug: k.name, title: d.title, category: d.category, tarih: new Date(d.date) });
  }
  const sonBulten = Math.max(0, ...tumu.filter((h) => h.category === KATEGORI).map((h) => h.tarih.getTime()));
  const haberler = tumu
    .filter((h) => h.category !== KATEGORI && h.tarih.getTime() > sonBulten && simdi - h.tarih <= AZAMI_YAS_MS && h.tarih <= simdi)
    .sort((a, b) => b.tarih - a.tarih);
  // Standartlar: kırmızı süzgeç madde madde; kırmızı çıkan tek haber bültenden atlanır, bülten bütünüyle düşmez.
  const temiz = [];
  for (const h of haberler) {
    const std = standartDenetle({ dil: 'tr', baslik: h.title });
    if (std.karar === 'kirmizi') console.log(`Bülten maddesi atlandı (${h.slug}): ${standartOzeti(std)}`);
    else temiz.push(h);
  }
  haberler.splice(0, haberler.length, ...temiz);
  if (haberler.length < EN_AZ) {
    console.log('Bülten için yeni haber yok.');
    return null;
  }
  const { slug, md } = bultenYaz({ donem, simdi, haberler });
  const klasor = path.join(kok, slug);
  if (await var_(klasor)) {
    console.log(`${slug} zaten var, atlandı.`);
    return null;
  }
  await mkdir(klasor, { recursive: true });
  await writeFile(path.join(klasor, 'index.md'), md, 'utf8');
  console.log(`Yazıldı: ${slug} (${haberler.length} haber)`);
  return slug;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Standartlar: acil durdurma açıksa bülten yazılmaz.
  const dur = await yayinDurduMu({ url: process.env.MOTOR_URL, anahtar: process.env.MOTOR_ANAHTARI, site: 'kifobu' });
  if (dur.durdu) console.log(`Acil durdurma açık: ${dur.neden}`);
  else console.log(`Acil durdurma kontrolü: ${dur.neden}`);
  if (dur.ulasilamadi) process.exitCode = 1; // saate ulaşılamadı: iş kırmızı biter, sahibin durdurmasında yeşil kalır
  const slug = dur.durdu ? null : await calistir({ donem: process.argv[2] || undefined });
  if (process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT, `yazildi=${slug ? 1 : 0}\nslug=${slug ?? ''}\n`, { flag: 'a' });
}
