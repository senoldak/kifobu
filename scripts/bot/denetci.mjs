// Yazı işleri: yapay zekânın yazdığı haberi yayından önce denetler, düzelttirir ve dilini temizler.
//
// Sıra (denetle):
//   1. Kesin (yapay zekâsız) kontroller: rakamlar, künye, alıntılar, özel adlar kaynakta var mı;
//      kaynağın cümleleri kopyalanmış mı; göreli zaman ifadesi var mı.
//   2. Yazı işleri müdürü: haberi kaynaklarla madde madde karşılaştırır (Basın Meslek İlkeleri).
//   3. Sorun varsa muhabire düzelttirilir (en fazla 2 tur).
//   4. Redaktör: sadece dil (TDK yazımı, çeviri kokan ifadeler, tık tuzağı); olguları bozarsa redaksiyon atılır.
//   5. Son kesin kontrol; sorun kalırsa en fazla SON_TUR kez daha düzeltme. Yine kalırsa haber yayımlanmaz
//      (taslak da açılmaz; elle kontrol gerekmesin diye). Kopya sorununda metin baştan yeniden kurdurulur.
import { gemini } from './lib.mjs';
import { YAZIM_KURALLARI } from './yazar.mjs';
import { ZAMAN, MEDYA, medyaGizle, yerelDuzelt, ilgiliKisim } from './yerel.mjs';
import { olcekKontrol } from './olcek.mjs';
import { BASLIK_EN_FAZLA, baslikKurallari } from './baslik-kural.mjs';
import { dilDuzeltTr, dilSorunlariTr, kesinSorunlar, sorunListesi, REDAKSIYON_KURALLARI_TR } from './dil-tr.mjs';
import { DUZELTME_SEMASI, duzeltmeBicimi, duzeltmeleriUygula, govdeSiniri } from './duzeltme.mjs';

const SON_TUR = 3;
const CALISMADI = 'Yazı işleri kontrolü çalıştırılamadı';
const tamMetin = (h) => `${h.title}\n${h.description}\n${h.body}`;

// ── Rakamlar ───────────────────────────────────────────────────────────
// "1.1" (İngilizce yazım) ile "1,1" (Türkçe) aynı olabilir; "1.100.000" binlik noktalıdır.
// Her rakam için olası değerlerin hepsi üretilir, kaynakta biri varsa (ölçek ve %1 yuvarlama dahil) kabul edilir.
const RAKAM = /\d+(?:[.,]\d+)*/g;
function degerler(raw) {
  const out = new Set();
  const ayraclar = raw.match(/[.,]/g) ?? [];
  if (!ayraclar.length) return new Set([Number(raw)]);
  const gruplar = raw.split(/[.,]/);
  const ucluGrup = gruplar.slice(1).every((g) => g.length === 3);
  // Hepsi binlik ayraç: 1.100.000 / 1,100,000
  if (ucluGrup) out.add(Number(gruplar.join('')));
  // Son ayraç ondalık: 1.1 / 2,8 / 1.234,5
  const son = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  out.add(Number(raw.slice(0, son).replace(/[.,]/g, '') + '.' + raw.slice(son + 1)));
  return out;
}
const OLCEK = [1, 1e3, 1e6, 1e9, 1e-3, 1e-6, 1e-9];
function kaynakDegerleri(kaynak) {
  const s = new Set();
  for (const m of kaynak.matchAll(RAKAM)) for (const d of degerler(m[0])) s.add(d);
  return s;
}
const uyar = (n, bilinen, olcekli = true) =>
  [...bilinen].some((k) => k && (olcekli ? OLCEK : [1]).some((o) => Math.abs(k - n * o) / Math.abs(k) <= 0.01));

export function rakamKontrol(metin, kaynak) {
  const bilinen = kaynakDegerleri(kaynak);
  const bakildi = new Set();
  const sorunlar = [];
  for (const m of metin.matchAll(RAKAM)) {
    const raw = m[0];
    if (bakildi.has(raw)) continue;
    bakildi.add(raw);
    const adaylar = [...degerler(raw)];
    if (adaylar.every((n) => Number.isInteger(n) && n <= 12)) continue;
    // Yıllar birebir eşleşmeli.
    const yil = adaylar.length === 1 && Number.isInteger(adaylar[0]) && adaylar[0] >= 1900 && adaylar[0] <= 2100;
    if (adaylar.some((n) => bilinen.has(n)) || (!yil && adaylar.some((n) => uyar(n, bilinen)))) continue;
    sorunlar.push(`"${raw}" rakamı kaynakta yok`);
  }
  return sorunlar;
}

export function kunyeKontrol(kunye, kaynak) {
  const sorunlar = [];
  const bilinen = kaynakDegerleri(kaynak);
  for (const alan of ['toplanan', 'hedef', 'yatirimci']) {
    const n = kunye[alan];
    if (n && !uyar(n, bilinen)) sorunlar.push(`Künyedeki ${alan} (${n}) kaynaktaki hiçbir rakamla uyuşmuyor`);
  }
  if (kunye.girisim && !kaynak.toLocaleLowerCase('tr-TR').includes(kunye.girisim.toLocaleLowerCase('tr-TR'))) {
    sorunlar.push(`Künyedeki girişim adı "${kunye.girisim}" kaynakta geçmiyor`);
  }
  return sorunlar;
}

// ── Alıntılar ──────────────────────────────────────────────────────────
const norm = (s) =>
  s
    .replace(/[“”"‘’'«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('tr-TR');

export function alintiKontrol(metin, kaynak) {
  const k = norm(kaynak);
  const alintilar = [...metin.matchAll(/[“"]([^”"]{15,})[”"]/g)].map((m) => m[1]);
  return alintilar
    .flatMap((s) => s.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 15 && !k.includes(norm(s).replace(/[.!?,]$/, '')))
    .map((s) => `Alıntı kaynakta kelimesi kelimesine yok: “${s.slice(0, 80)}”`);
}

// ── Özel adlar ─────────────────────────────────────────────────────────
// Cümle ortasında büyük harfle başlayan kelimeler (kesme işaretinden sonraki ek atılarak) kaynakta geçmeli.
const HER_ZAMAN = new Set(['türkiye', 'türk', 'abd', 'avrupa', 'seri', 'tohum', 'girişim', 'kitle', 'spk', 'tl', 'kifobu']);
// Kaynak İngilizceyken Türkçeye çevrilen ülke, şehir ve kurum adları ("European Commission" → "Avrupa Komisyonu")
// kaynakta harfiyen geçemez; bu kökle başlayan kelimeler sayılmaz. Gerçek ad hataları yazı işleri kontrolünde yakalanır.
const TURKCE_KOKLER = [
  ...'komisyon üniversite bakanlı başbakan cumhurbaşkan parlamento meclis hükümet merkez bankas devlet birleşik krallı emirlik federal cumhuriyet belediye vali kurul kurum ajans enstitü vakf derneğ birliğ konsey zirve fuar fon'.split(' '),
  ...'amerika ingiltere almanya fransa hollanda belçika isveç norveç danimarka finlandiya ispanya italya isviçre avusturya polonya irlanda portekiz yunanistan estonya letonya litvanya çekya macaristan romanya ukrayna rusya japonya çin hindistan kore güney kuzey doğu batı tayland singapur endonezya malezya vietnam filipin brezilya meksika kanada avustralya suudi arabistan katar mısır israil afrika asya nijerya kenya londra brüksel cenevre zürih münih kopenhag stokholm varşova lizbon viyana prag kaliforniya teksas silikon vadi gent'.split(' '),
];
export function adKontrol(metin, kaynak) {
  const k = kaynak.toLocaleLowerCase('tr-TR');
  const bulunan = new Set();
  // Alıntıların içi alıntı kontrolünde zaten kelimesi kelimesine aranıyor.
  const alintisiz = metin.replace(/[“"][^”"]*[”"]/g, ' ');
  for (const cumle of alintisiz.split(/(?<=[.!?:])\s+|\n+/)) {
    const ilk = cumle.trim().match(/^[“"\-–*#\s]*([\p{L}\d]+)/u)?.[1];
    for (const kelime of cumle.match(/(?<![\p{L}\d])\p{Lu}[\p{L}\d.&-]{1,}/gu) ?? []) {
      if (kelime === ilk) continue;
      const kok = kelime.split(/[’']/)[0].replace(/[.-]+$/, '');
      const lk = kok.toLocaleLowerCase('tr-TR');
      if (lk.length < 2 || HER_ZAMAN.has(lk) || k.includes(lk) || TURKCE_KOKLER.some((t) => lk.startsWith(t))) continue;
      bulunan.add(kok);
    }
  }
  return [...bulunan].map((w) => `"${w}" adı kaynakta geçmiyor`);
}

// ── Kopya ──────────────────────────────────────────────────────────────
// Kaynakla art arda 10 kelimesi aynı olan parçalar; birden fazlası kopya sayılır.
// (Daha kısa eşik "X, Seri A turunda 1,1 milyon dolar" gibi kaçınılmaz olgu kalıplarını da yakalıyor.)
const kelimeler = (s) => norm(s).replace(/[^\p{L}\d\s]/gu, ' ').split(/\s+/).filter(Boolean);
export function kopyaKontrol(metin, kaynak, n = 10) {
  const kk = kelimeler(kaynak);
  const seritler = new Set();
  for (let i = 0; i + n <= kk.length; i++) seritler.add(kk.slice(i, i + n).join(' '));
  const mk = kelimeler(metin.replace(/[“"][^”"]*[”"]/g, ' '));
  const kopyalar = [];
  for (let i = 0; i + n <= mk.length; i++) {
    const s = mk.slice(i, i + n).join(' ');
    if (seritler.has(s)) {
      kopyalar.push(s);
      i += n - 1;
    }
  }
  return kopyalar.length >= 2
    ? [`Metin kaynağın cümlelerini kopyalıyor (${kopyalar.length} parça, ör. "${kopyalar[0]}"); olguları koruyup cümleleri yeniden kur`]
    : [];
}

// ── Göreli zaman ───────────────────────────────────────────────────────
export function zamanKontrol(metin) {
  const bulunan = [...new Set((metin.replace(/[“"][^”"]*[”"]/g, ' ').match(ZAMAN) ?? []).map((w) => w.toLocaleLowerCase('tr-TR')))];
  return bulunan.length ? [`Göreli zaman ifadesi (${bulunan.join(', ')}) haber geç okunduğunda yanlış olur; tarih yaz ya da kaldır`] : [];
}

// ── Yayın kuruluşu adı ─────────────────────────────────────────────────
// kifobu kaynak site ya da yayın kuruluşu adı vermez (sahibin kararı); metinde geçerse haber yayınlanmaz.
export function medyaKontrol(metin) {
  const bulunan = [...new Set(metin.match(MEDYA) ?? [])];
  return bulunan.length ? [`Yayın kuruluşu adı geçiyor (${bulunan.join(', ')}); bu adı ve yalnızca ona dayanan bilgiyi çıkar`] : [];
}

// ── Uzunluk ─────────────────────────────────────────────────────────────
// Hedef 250–400 kelime; 200 kelimenin altındaki metin yayımlanmaz (düzeltme turlarında kaynaktaki olgularla uzatılır).
export const EN_AZ_KELIME = 200;
export const HEDEF_KELIME = '250-400';
// Derleme alt sınırı: havuzdaki haberlerin kaynağı zaten azdır; 8 haberlik derleme bile 160 kelimeyi, tek haberin eşiğini (200) geçemez.
// Haber sayısı arttıkça 20 kelime/haber, en çok EN_AZ_KELIME.
export const derlemeEnAz = (n) => Math.min(EN_AZ_KELIME, Math.max(150, n * 20));
export const kelimeSayisi = (metin = '') => (String(metin).match(/[\p{L}\d]+(?:[’'.,-][\p{L}\d]+)*/gu) ?? []).length;
export function uzunlukKontrol(govde, enAz = EN_AZ_KELIME, hedef = HEDEF_KELIME) {
  const n = kelimeSayisi(govde);
  return n < enAz
    ? [`Metin çok kısa (${n} kelime; en az ${enAz}, hedef ${hedef}): kaynaklardaki olgularla (tutar, hedef, platform, tarih, yatırımcılar, girişimin işi, paranın kullanımı) uzat; kaynakta olmayan bilgi ekleme`]
    : [];
}

// ── Başlık ─────────────────────────────────────────────────────────────
// Arama kuralı (2026-10-15): başlık okurun arayacağı kelimeyle (girişim, platform, kurum adı ya da konu) başlar.
// "SPK: ..." / "Kurum: ..." gibi iki noktalı başlangıç ve belirsiz başlık ("Bu girişim ...", "Neden ...?") yayımlanmaz.
// Yalnız yeni yazılan haberlere uygulanır; yayımlanmış başlıklar ve adresler değiştirilmez.
const BELIRSIZ_BAS = /^(?:bu|şu|o|işte|neden|nasıl|hangi|kim|ne|bir|birkaç|bazı)(?![\p{L}\p{N}])/iu;
export const EN_AZ_BASLIK_KELIMESI = 4;
// Derleme başlığının sonuna " · 18 Ekim, öğle" (~17 karakter) eklenir; toplam 80'i geçmesin.
export const DERLEME_BASLIK_EN_FAZLA = 62;
export function baslikKontrol(baslik = '', { enFazla = BASLIK_EN_FAZLA } = {}) {
  const b = String(baslik).trim();
  const sorunlar = [];
  // Saat (10:30) ya da oran (1:2) değil, "Önek: başlık" kalıbı: ilk 40 karakterde iki nokta ve ardından boşluk.
  if (/^[^:]{1,40}:\s/u.test(b)) {
    sorunlar.push(`Başlık "${b.split(':')[0]}:" gibi iki noktalı bir önekle başlıyor; öneki kaldır, başlığı aranan kelimeyle (girişim, platform ya da kurum adı) başlayan düz bir cümle olarak kur`);
  }
  // "İ" büyük harfinin küçüğü Unicode'da tek harf değil; karşılaştırma için sadeleştirilir.
  if (BELIRSIZ_BAS.test(b.replace(/^İ/, 'i'))) {
    sorunlar.push(`Başlık belirsiz bir kelimeyle başlıyor ("${b.split(/\s+/)[0]}"); başlığı girişimin, platformun ya da kurumun adıyla başlat`);
  }
  if (/[?!]$/.test(b)) sorunlar.push('Başlık soru ya da ünlemle bitiyor; olguyu düz cümleyle söyle');
  if ((b.match(/[\p{L}\d]+/gu) ?? []).length < EN_AZ_BASLIK_KELIMESI) {
    sorunlar.push(`Başlık çok kısa ve belirsiz (en az ${EN_AZ_BASLIK_KELIMESI} kelime): kim, ne yaptı, ne kadar`);
  }
  // Ortak kurallar (standartlar/BASLIK-VE-ADRES.md): uzunluk, noktalı virgül, uzun tire, sondaki nokta, çeviri kalıpları.
  sorunlar.push(...baslikKurallari(b, { dil: 'tr', enFazla }));
  return sorunlar;
}

// ── Türkçe harf ──────────────────────────────────────────────────────────
// 28 Ekim 2026 (kifobu, Deetken Impact): model bütün haberi ç/ğ/ı/ö/ş/ü olmadan yazdı ve hiçbir kontrol yakalamadı.
// Arşivde bu harflerin harflere oranı en düşük %2,6 (İngilizce adı bol bültenler); eşik %1,5. Kısa metne bakılmaz.
const TR_HARF = /[çğıöşüÇĞİÖŞÜ]/g;
export function turkceHarfKontrol(metin = '') {
  const s = String(metin);
  const harf = (s.match(/\p{L}/gu) ?? []).length;
  if (harf < 300) return [];
  const tr = (s.match(TR_HARF) ?? []).length;
  return tr / harf < 0.015
    ? ['Metin Türkçe harfler olmadan yazılmış (ç, ğ, ı, ö, ş, ü neredeyse hiç yok); aynı metni Türkçe harflerle yeniden yaz, içeriği değiştirme']
    : [];
}

// ── Alfabe karışması ─────────────────────────────────────────────────────
// 2 Kasım 2026 yazım taraması: model Türkçe sözcüklere Arap, Kiril, Malayalam ve Tamil harfi karıştırmıştı
// ("milyار", "gerileді", "sistemங்கள்"); Türkçe harf kontrolü bunları yakalamaz. Latin harfli bir sözcükte Latin ve
// Yunan dışında bir alfabeden harf varsa sorun döner. Bütünüyle başka alfabede yazılmış ad ya da alıntıya bakılmaz.
const LATIN = /\p{Script=Latin}/u;
const YABANCI_HARF = /[^\p{Script=Latin}\p{Script=Greek}\p{M}]/u;
export function alfabeKontrol(metin = '') {
  const bulunan = [...new Set((String(metin).match(/[\p{L}\p{M}]+/gu) ?? []).filter((s) => LATIN.test(s) && YABANCI_HARF.test(s)))];
  return bulunan.length
    ? [`Sözcüklere başka alfabeden harf karışmış (${bulunan.slice(0, 5).join(', ')}); bu sözcükleri yalnız Latin harfleriyle doğru yaz`]
    : [];
}

// Standartlar Faz 1 ölçek kontrolü: metindeki ve künyedeki tutar, kaynaktaki tutardan 10 kat ya da daha fazla
// kaymışsa (crore/lakh/milyar çevirisi) sorun olur; düzelmezse haber yayımlanmaz.
const kunyeTutarlari = (k = {}) => [k.toplanan, k.hedef].map(Number).filter((n) => n > 0);
export function kesinKontroller(h, kaynak, { enAz, hedef, baslikEnFazla } = {}) {
  const m = tamMetin(h);
  return [...baslikKontrol(h.title, { enFazla: baslikEnFazla }), ...uzunlukKontrol(h.body, enAz, hedef), ...rakamKontrol(m, kaynak), ...olcekKontrol(m, kaynak, { mutlak: kunyeTutarlari(h.kunye) }), ...kunyeKontrol(h.kunye ?? {}, kaynak), ...alintiKontrol(m, kaynak), ...adKontrol(m, kaynak), ...kopyaKontrol(h.body, kaynak), ...zamanKontrol(m), ...medyaKontrol(m), ...turkceHarfKontrol(`${h.title}\n${h.body}`), ...alfabeKontrol(m)];
}

// "Neden önemli" ve kısa maddeler düzeltme turunda yeniden yazılmaz (muhabir yalnız başlık/spot/metin döndürür);
// kaynakta doğrulanamayan rakam ya da ölçek hatası taşıyan madde yayımlanmadan düşer, haber durmaz (rakam şeridi düzeni).
// Ölçüm (20 Ekim, son 100 haber): ek alanı denetime sokup bekletmek haberlerin %12'sine kadarını durdurabilirdi.
const ekGecer = (s, kaynak) => !rakamKontrol(s, kaynak).length && !olcekKontrol(s, kaynak).length && !alintiKontrol(s, kaynak).length;
export function ekAlanlariSuz(h, kaynak) {
  const out = { ...h };
  if (typeof h.why_matters === 'string' && h.why_matters && !ekGecer(h.why_matters, kaynak)) out.why_matters = '';
  if (Array.isArray(h.key_points)) out.key_points = h.key_points.filter((p) => typeof p === 'string' && ekGecer(p, kaynak));
  return out;
}

const tamMetinKisa = (h) => `BAŞLIK: ${h.title}\nSPOT: ${h.description}\nMETİN:\n${h.body}`;

const DEGERLENDIRME_SEMASI = {
  type: 'object',
  properties: {
    onay: { type: 'boolean' },
    sorunlar: { type: 'array', items: { type: 'string' }, description: 'Somut sorunlar; onaylıysa boş' },
  },
  required: ['onay', 'sorunlar'],
};

const METIN_SEMASI = {
  type: 'object',
  properties: { title: { type: 'string' }, description: { type: 'string' }, body: { type: 'string' } },
  required: ['title', 'description', 'body'],
};

// Kota (20 Ekim): ayrı redaksiyon çağrısı günde ~40 istekti. Onay veren değerlendirme redaksiyonu aynı yanıtta verir.
const DEGERLENDIRME_REDAKSIYON_SEMASI = {
  type: 'object',
  properties: { ...DEGERLENDIRME_SEMASI.properties, duzeltilmis: METIN_SEMASI },
  required: ['onay', 'sorunlar'],
};

// ── 2. Yazı işleri müdürü ──────────────────────────────────────────────
export async function degerlendir(h, kaynak, uzunluk = {}, { redaksiyon = null } = {}) {
  const sorunlar = kesinKontroller(h, kaynak, uzunluk);
  const r = await gemini({
    denetim: true,
    schema: redaksiyon ? DEGERLENDIRME_REDAKSIYON_SEMASI : DEGERLENDIRME_SEMASI,
    prompt: `Sen kifobu'nun yazı işleri müdürüsün. Yapay zekânın yazdığı bir haber taslağını yayından önce kaynaklarla karşılaştırıyorsun (Basın Meslek İlkeleri). Sıkı ol: şüphe varsa onaylama.

Şunlardan biri varsa onay=false ver ve sorunu kısaca, somut olarak yaz:
1. Taslaktaki bir olgu (rakam, ad, unvan, tarih, yer, şirket, olay) kaynaklarda yok ya da yanlış aktarılmış.
2. Şirketin ya da kişinin iddiası, hedefi ya da yorumu olgu gibi sunulmuş; kime ait olduğu belirtilmemiş.
3. Başlık ya da spot metnin desteklediğinden fazlasını söylüyor, abartıyor ya da yanıltıyor; tık tuzağı.
4. Taslakta muhabirin kendi yorumu, övgü, abartılı ya da duygusal kelimeler, spekülasyon var.
5. Anlam kayması: "planlıyor" → "yaptı", "iddia" → "kesinleşti", "görüşüyor" → "anlaştı", "söylenti" → "açıkladı" gibi.
6. Özel hayat, suç, çocuklar, sağlık gibi özen gerektiren bir konu var ve özensiz işlenmiş.
7. Kaynak site adı anılmış ("X'in haberine göre" gibi); kifobu kaynak site adı vermez.
8. Dil bozuk, anlaşılmaz ya da Türkçe değil.

Hiçbiri yoksa onayla. Küçük dil iyileştirmeleri onaylamama sebebi değildir.

KAYNAKLAR:
${ilgiliKisim(kaynak, tamMetin(h), 14000)}

TASLAK:
${tamMetinKisa(h)}${redaksiyon ? `

Onay verirsen (onay=true) "duzeltilmis" alanında aynı haberin redaksiyonunu da ver (son okuma): SADECE dilini düzelt, içeriğine asla dokunma. Metin zaten doğruysa aynen ver. Onay vermezsen "duzeltilmis" alanını boş bırak.

${redaksiyonKurallari(redaksiyon.derleme)}` : ''}`,
  });
  if (!r) return { onay: false, sorunlar: [...sorunlar, CALISMADI] };
  sorunlar.push(...r.sorunlar);
  const onay = r.onay && sorunlar.length === 0;
  const d = r.duzeltilmis;
  const duzeltilmis = onay && d?.title && d?.description && d?.body ? { title: d.title, description: d.description, body: d.body } : null;
  return { onay, sorunlar, duzeltilmis };
}

// ── 3. Muhabire düzeltme ───────────────────────────────────────────────
export async function duzelt(h, kaynak, sorunlar, { enAz, hedef } = {}) {
  const r = await gemini({
    schema: METIN_SEMASI,
    prompt: `Sen kifobu'nun muhabirisin. Yazı işleri müdürü taslağında sorunlar buldu. Kaynaklara sıkı sıkıya bağlı kalarak hepsini düzelt: kaynakta olmayan bilgiyi çıkar, iddiaları sahibine atfet, alıntıları kelimesi kelimesine ver ya da dolaylı anlatıma çevir, kopyalanan cümleleri kendi cümlelerinle yeniden kur. "Kaynakta yok" denen rakam ya da ad ya çıkarılır ya da kaynaktaki hâliyle yazılır. Biçimi koru; metin ${hedef ?? HEDEF_KELIME} kelime olmalı${enAz ? ` (en az ${enAz}; derlemede "## " ara başlıkları ve haber başına bir paragraf düzenini koru)` : ''} (kısaysa yalnızca kaynaklardaki olgularla uzat). Kaynakta olmayan bilgi ekleme.

${YAZIM_KURALLARI}

SORUNLAR:
${sorunlar.map((s) => `- ${s}`).join('\n')}

KAYNAKLAR:
${ilgiliKisim(kaynak, tamMetin(h), 14000)}

TASLAK:
${tamMetinKisa(h)}`,
  });
  return r ? { ...h, ...r } : h;
}

// ── 4. Redaktör ────────────────────────────────────────────────────────
// Kurallar ortak: yazı işleri onay verdiği çağrıda redaksiyonu da döndürebilir (degerlendir, redaksiyon seçeneği).
function redaksiyonKurallari(derleme) {
  return `Düzelt:
- Yazım ve noktalama: TDK Yazım Kılavuzu. Bağlaç "de/da" ve "ki" ayrı, ekler bitişik; kesme işareti özel adlarda ("Apple'ın", "Türkiye'de"); "yapay zekâ", "mi" soru eki ayrı.
- Çeviri kokan ifadeler ve gereksiz yabancı kelimeler: "-den dolayı olarak", "bir şekilde", "konumlandırıyor", "ilgili olarak", "gerçekleştirdi" (yerine "yaptı"), "sağlamakta" (yerine "sağlıyor"); doğal Türkçe karşılıkları kullan. Marka, ürün ve şirket adları değişmez.
- Haber dili: kısa ve net cümleler (tercihen 25 kelimenin altında), etken çatı, bir cümlede bir bilgi. "olduğu ifade ediliyor", "kaydediliyor", "belirtiliyor" gibi kalıpları üst üste kullanma.
- Başlık: sadece ilk kelime ve özel adlar büyük harfle başlar; tık tuzağı ("İşte nedeni", "Şok", "Herkes bunu konuşuyor") ve ünlem yok; sonda nokta yok. Başlık aranan kelimeyle (girişimin, platformun ya da kurumun adı) başlar; "SPK: ..." gibi iki noktalı önek eklenmez, varsa düz cümleye çevrilir.
- Tekrarlar: Spot ile ilk cümle aynı olmasın; aynı ifade art arda tekrar etmesin.
- Klişe ve süslü ifadeler: "bayrağı devraldı", "koltuğa oturdu", "yeni bir sayfa açtı", "göz kamaştırdı" yerine düz anlatım.
- Rakam yazımı: ondalık virgül (1,1), binlik nokta (2.500), yüzde işareti önde (%40), tarih "10 Ekim 2026".
- "bugün", "dün", "yarın" gibi göreli zaman ifadeleri metinde tarih varsa onunla değiştirilir, yoksa çıkarılır.

Değiştirme:
- Olgular, rakamlar, adlar, tarihler ve bilgilerin sırası.
- Doğrudan alıntıların sözcükleri.
- Atıflar ("şirketin açıklamasına göre").
- Uzunluk (belirgin biçimde).
- Paragraf yapısı: ${derleme ? 'derlemedeki "## " ara başlıkları ve haber başına bir paragraf düzeni kalır' : 'metin 4-6 paragraf kalır'}; paragrafları tek bir blokta birleştirme. Paragraflar arasında boş satır olur.`;
}

// Dil redaksiyonu (12 Kasım): ortak dil masası kuralları sistem istemidir; kaynak ve kodun bulduğu sorun listesi istemle gider.
// Site biçimi kuralları ortak metindeki "yüzde N" örneklerinin yerine geçer.
const KIFOBU_DIL_EKI = `Site biçimi (yukarıdaki kurallarla çelişirse bu geçerli):
- Yüzde işareti önde: %40, %8,6 ("yüzde 40" yazma). Tarih "10 Ekim 2026".
- "de/da" ve "ki" bağlaçları ayrı, ekler bitişik; "mi" soru eki ayrı; "yapay zekâ".
- Başlıkta yalnız ilk sözcük ve özel adlar büyük harfle başlar, sonda nokta ve ünlem yok.
- "bugün", "dün", "yarın" gibi göreli zamanı çıkar ya da tarihle değiştir.`;

const aralikIcinde = (once, yeni) => {
  const a = kelimeSayisi(once.body);
  const b = kelimeSayisi(yeni.body);
  return a === 0 || (b >= a * 0.9 && b <= a * 1.15);
};

// Güvenli (anlamı değiştirmeyen) düzeltmeler; yüzde kifobu biçimine (%40) çevrilir.
const DIL_ALANLARI = ['title', 'description', 'body', 'why_matters'];
export function dilDuzeltHaber(h) {
  const y = { ...h };
  for (const a of DIL_ALANLARI) if (typeof y[a] === 'string' && y[a]) y[a] = dilDuzeltTr(y[a], { yuzde: 'isaret' });
  if (Array.isArray(y.key_points)) y.key_points = y.key_points.map((p) => (typeof p === 'string' ? dilDuzeltTr(p, { yuzde: 'isaret' }) : p));
  return y;
}

// Başlık, spot ve gövdedeki dil sorunları. Tek haberde ara başlık yok; derlemede "## " kategori başlıkları meşru.
export function dilSorunlariHaber(h, { derleme = false } = {}) {
  return [
    ...dilSorunlariTr(h.title ?? ''),
    ...dilSorunlariTr(h.description ?? ''),
    ...dilSorunlariTr(h.body ?? '', { govde: true, araBaslikYasak: !derleme }),
  ];
}

// Tek redaksiyon çağrısı: sorun listesi ve (varsa) önceki denemenin ret nedenleriyle. Yanıt yoksa null.
async function redakteCagri(h, { derleme, kaynak, sorunlar, retNedenleri }) {
  const liste = sorunListesi(sorunlar);
  const yapi = derleme ? 'derlemedeki "## " ara başlıkları ve haber başına bir paragraf düzeni kalır' : 'ara başlık ekleme; paragrafları birleştirme, aralarında boş satır olur';
  return gemini({
    sistem: `${REDAKSIYON_KURALLARI_TR}\n\n${KIFOBU_DIL_EKI}\n- Paragraf yapısı: ${yapi}.`,
    // Cümle düzeltmeli çıktı (25 Kasım 2026): model alanları baştan yazmaz, yalnız değişen cümleleri döndürür (duzeltme.mjs).
    schema: DUZELTME_SEMASI,
    dusunme: 'medium',
    sicaklik: null, // Sıcaklık gönderilmez (null): Gemini 3'te düşük sıcaklık redaksiyonu kaçak yanıta sokuyordu (24 Kasım 2026).
    prompt: `Aşağıdaki haberin SADECE dilini düzelt. Olgu, rakam, ad, tarih ve alıntı içeriği kaynakla birebir uyumlu kalmalı; metni kısaltma.
${liste ? `\nKodun bulduğu dil sorunları (hepsini gider):\n${liste}\n` : ''}${retNedenleri.length ? `\nÖnceki redaksiyon reddedildi; bu sefer şunlara dikkat et:\n${retNedenleri.map((n) => `- ${n}`).join('\n')}\n` : ''}
KAYNAKLAR (olguları doğrulamak için; metne ekleme yapma):
${ilgiliKisim(kaynak, tamMetin(h), 6000)}

HABER ALANLARI (JSON):
${JSON.stringify({ title: h.title, description: h.description, body: h.body }, null, 2)}

${duzeltmeBicimi('tr')}`,
  });
}

// Redaksiyon çıktısı kabul edilir: kesin kontrollerde yeni sorun yok ve gövde uzunluğu önceki metnin %90-115'i.
function redaksiyonRetNedenleri(once, yeni, kaynak, uzunluk) {
  const eski = new Set(kesinKontroller(once, kaynak, uzunluk));
  const nedenler = kesinKontroller(yeni, kaynak, uzunluk).filter((x) => !eski.has(x));
  if (!aralikIcinde(once, yeni)) nedenler.push(`Gövde uzunluğu %90-115 dışında (${kelimeSayisi(once.body)} → ${kelimeSayisi(yeni.body)} kelime)`);
  return nedenler;
}

/**
 * Dil redaksiyonu: kabul koşulu sağlanmazsa nedenlerle bir kez yeniden dener; yine olmazsa önceki metni korur ve
 * "dil redaksiyonu atıldı: <neden>" yazar. Dönüş: { haber, kabul, nedenler }.
 */
export async function redakteDene(h, kaynak, { derleme = false, uzunluk = {}, sorunlar = [] } = {}) {
  let retNedenleri = [];
  for (let deneme = 1; deneme <= 2; deneme++) {
    const r = await redakteCagri(h, { derleme, kaynak, sorunlar, retNedenleri });
    const u = r && Array.isArray(r.duzeltmeler) ? duzeltmeleriUygula({ title: h.title ?? '', description: h.description ?? '', body: h.body ?? '' }, r.duzeltmeler, { sinirlar: { body: govdeSiniri(h.body, uzunluk.enAz ?? EN_AZ_KELIME) } }) : null;
    // Uygulanabilir düzeltme yoksa metin olduğu gibi kalır (düzeltilecek bir şey bulunmadı).
    if (u && !u.uygulanan) return { haber: h, kabul: true, nedenler: [] };
    const yeni = u ? dilDuzeltHaber({ ...h, ...u.alanlar }) : null;
    retNedenleri = yeni ? redaksiyonRetNedenleri(h, yeni, kaynak, uzunluk) : ['Redaksiyon yanıtı alınamadı'];
    if (!retNedenleri.length) return { haber: yeni, kabul: true, nedenler: [] };
  }
  console.log(`  dil redaksiyonu atıldı: ${medyaGizle(retNedenleri.join(' | '))}`);
  return { haber: h, kabul: false, nedenler: retNedenleri };
}

// ── Tüm süreç ──────────────────────────────────────────────────────────
/**
 * Haberi denetler; { haber, sorunlar, notlar } döner. sorunlar boş değilse haber yayımlanmamalı.
 * opts (yalnız dilim derlemesi): { enAz, hedef, uzat(taslak, kelime) → taslak }. enAz derlemeEnAz(n) alt sınırıdır;
 * kısa taslak ilk değerlendirmeden önce (eşikten bağımsız) uzat ile genişletilir; düzeltme turu derlemeyi alt sınırın
 * altına indirirse bir kez daha genişletilir (18 Ekim'de finfolis'te 8 haber 135 kelimeye inmişti).
 */
export async function denetle(h, kaynak, opts = {}) {
  const { enAz, hedef, uzat } = opts;
  // uzat yalnız derlemede verilir; derleme başlığına dilim eki eklendiği için sınırı daha kısadır.
  const uzunluk = { enAz, hedef, ...(uzat ? { baslikEnFazla: DERLEME_BASLIK_EN_FAZLA } : {}) };
  const kisa = (t) => enAz !== undefined && kelimeSayisi(t.body) < enAz;
  let uzatmaOncesi = null; // son durdurma gerekçesinde uzatmanın çalışıp çalışmadığı görünsün
  const uzatmayi = async (t, neden) => {
    const once = kelimeSayisi(t.body);
    uzatmaOncesi ??= once;
    const y = await uzat(t, once);
    console.log(`  derleme uzatma (${neden}): ${once} → ${kelimeSayisi(y.body)} kelime (en az ${enAz})`);
    return y;
  };
  let yenidenUzatildi = false;
  const duzeltIle = async (t, sorunlar) => {
    let y = await duzelt(t, kaynak, sorunlar, uzunluk);
    // Düzeltme sorunlu cümleleri silerek derlemeyi alt sınırın altına indirebilir: bir kez yeniden genişlet.
    if (uzat && kisa(y) && !yenidenUzatildi) {
      yenidenUzatildi = true;
      y = await uzatmayi(y, 'düzeltme sonrası');
    }
    return y;
  };

  // Basit sorunlar (göreli zaman, yayın kuruluşu atfı) yapay zekâya gitmeden yerelde düzeltilir.
  let taslak = yerelDuzelt(h);
  if (uzat && kisa(taslak)) taslak = await uzatmayi(taslak, 'değerlendirme öncesi');
  const notlar = [];
  // Standartlar: müdür onayı yoksa (iki turda da ret) ya da onaydan sonra metin düzeltme turuyla değiştiyse, son metin müdüre yeniden sorulur.
  let mudurOnayli = false;
  for (let tur = 1; tur <= 2; tur++) {
    const d = await degerlendir(taslak, kaynak, uzunluk);
    if (d.onay) {
      mudurOnayli = true;
      break;
    }
    console.log(`  yazı işleri ${tur}: ${medyaGizle(d.sorunlar.join(' | '))}`);
    notlar.push(...d.sorunlar);
    taslak = await duzeltIle(taslak, d.sorunlar);
  }

  // Dil redaksiyonu her haberde ayrı çağrıyla çalışır (müdürün onay yanıtındaki redaksiyon artık kullanılmaz). Kabul
  // koşulu sağlanmazsa metin redaksiyonsuz kalır (redakteDene günlüğe yazar); dil kapısı bunu aşağıda ayrıca denetler.
  const derleme = Boolean(uzat);
  const dilTuru = async (t, sorunlar) => {
    const duzgun = dilDuzeltHaber(t);
    const sonuc = await redakteDene(duzgun, kaynak, { derleme, uzunluk, sorunlar: sorunlar ?? dilSorunlariHaber(duzgun, { derleme }) });
    if (!sonuc.kabul) notlar.push(`dil redaksiyonu atıldı: ${sonuc.nedenler.join('; ')}`);
    return sonuc.haber;
  };
  taslak = await dilTuru(taslak);

  // Son kesin kontrol; sorun kalırsa SON_TUR kez daha düzeltme ve redaksiyon.
  let sorunlar = kesinKontroller(taslak, kaynak, uzunluk);
  for (let tur = 1; tur <= SON_TUR && sorunlar.length; tur++) {
    console.log(`  son kontrol ${tur}: ${medyaGizle(sorunlar.join(' | '))}`);
    // Önce yerel düzeltme; sorun kalmazsa Gemini düzeltmesine gerek yok.
    const yerel = yerelDuzelt(taslak);
    const yerelSorun = kesinKontroller(yerel, kaynak, uzunluk);
    if (yerelSorun.length <= sorunlar.length) { taslak = yerel; sorunlar = yerelSorun; }
    if (!sorunlar.length) break;
    const ek = ['Alıntılar kaynaktan harfi harfine aynı sırayla kopyalanmalı; yapamıyorsan tırnaksız dolaylı anlatıma çevir.'];
    if (sorunlar.some((x) => x.startsWith('Metin kaynağın cümlelerini kopyalıyor'))) {
      ek.push('Metni baştan yeniden kur: bilgilerin sırasını değiştir, cümleleri böl ya da birleştir, kaynaktaki kelime dizilerini kullanma. Hiçbir yerde kaynaktan art arda 6 kelimeden uzun parça kalmasın (özel adlar ve rakamlar hariç).');
    }
    mudurOnayli = false;
    const son = await duzeltIle(taslak, [...sorunlar, ...ek]);
    taslak = await dilTuru(son);
    sorunlar = kesinKontroller(taslak, kaynak, uzunluk);
  }
  // Dil kapısı (yayından önce, kodla): güvenli düzeltmeler uygulanır; kesin sorun kalırsa yalnız onlarla bir redaksiyon
  // turu daha; yine kalırsa haber yayımlanmaz ("dil:" önekli gerekçe).
  if (!sorunlar.length) {
    taslak = dilDuzeltHaber(taslak);
    let dil = kesinSorunlar(dilSorunlariHaber(taslak, { derleme }));
    if (dil.length) {
      console.log(`  dil kapısı: ${medyaGizle(dil.map((x) => x.mesaj).join(' | '))}`);
      taslak = await dilTuru(taslak, dil);
      dil = kesinSorunlar(dilSorunlariHaber(taslak, { derleme }));
    }
    if (dil.length) {
      sorunlar = dil.map((x) => `dil: ${x.mesaj}${x.ornek ? ` («${x.ornek}»)` : ''}`);
      notlar.push(...sorunlar);
      console.log(`  dil kapısı engelledi: ${medyaGizle(sorunlar.join(' | '))}`);
    } else sorunlar = kesinKontroller(taslak, kaynak, uzunluk);
  }
  // Fail-closed: müdürün onayı olmayan metin yayımlanmaz (önceden müdürün son itirazı yayını durdurmuyordu).
  if (!sorunlar.length && !mudurOnayli) {
    const son = await degerlendir(taslak, kaynak, uzunluk);
    if (son.onay) mudurOnayli = true;
    else {
      console.log(`  yazı işleri son: ${medyaGizle(son.sorunlar.join(' | '))}`);
      sorunlar = [`Yazı işleri onayı alınamadı: ${son.sorunlar.join('; ')}`];
      notlar.push(...son.sorunlar);
    }
  }
  if (uzatmaOncesi !== null && sorunlar.some((x) => x.startsWith('Metin çok kısa'))) {
    sorunlar.push(`Metin çok kısa: uzatmadan önce ${uzatmaOncesi} kelime`);
  }
  // belirsiz: yazı işleri kontrolü hiç çalışmadı (boş yanıt, kota, zaman aşımı); olay reddedilmez, sonraki turda yeniden denenir.
  const belirsiz = sorunlar.some((x) => x.includes(CALISMADI));
  return { haber: ekAlanlariSuz(taslak, kaynak), sorunlar, notlar, belirsiz };
}
