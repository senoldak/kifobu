// calistir.test.mjs'nin alt sürecine --import ile yüklenen sahte ağ: akış, model ve saat yanıtları buradan döner, gerçek
// ağa hiçbir istek çıkmaz (tanınmayan adres hata verir ve cagrilar.jsonl'ye "bilinmeyen" düşer).
// Senaryo her istekte SAHTE_AG klasöründeki senaryo.json'dan okunur:
//   haberler: [{ ad, baslik, kaynakBaslik, uydurmaRakam? }], bozuk/asili: [ad], kesinti: bool, saat: { durdu } | 'yok'
//   ortak motor: akistaYok: [ad], kapi: { ad: 'kirmizi' | 'kota' }, defterYok: bool, defterKesik: bool (sonuç kaydı 400 alır)
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const DIZIN = process.env.SAHTE_AG;
const senaryo = () => JSON.parse(readFileSync(path.join(DIZIN, 'senaryo.json'), 'utf8'));
const kaydet = (tur, ad = null) => appendFileSync(path.join(DIZIN, 'cagrilar.jsonl'), `${JSON.stringify({ tur, ad })}\n`);

const GOVDE = [
  '{ad} siparişleri tek ekranda toplayan yeni panelini küçük işletmelerin kullanımına açtı. Şirketin açıklamasına göre panel, mağazaya gelen siparişleri, internetten verilenleri ve telefonla alınanları aynı listede gösteriyor.',
  'İşletme sahibi listeyi açtığında hangi siparişin hazırlandığını, hangisinin yola çıktığını ve hangisinin beklediğini görüyor. Geciken siparişler ayrı bir renkle işaretleniyor ve çalışana kısa bir hatırlatma gidiyor.',
  'Şirket, geliştirme sürecinde mahalle esnafıyla uzun görüşmeler yaptığını söylüyor. Bu görüşmelerde en sık duyulan şikâyet, aynı bilginin birkaç deftere ayrı ayrı yazılması oldu. Yeni panel bu tekrarı ortadan kaldırmayı amaçlıyor ve kayıtları kendiliğinden eşleştiriyor.',
  'Panel kurulum istemiyor. İşletme, telefonundan ya da bilgisayarından hesabına girip hemen çalışmaya başlayabiliyor. İnternet kesildiğinde girilen kayıtlar cihazda tutuluyor, bağlantı gelince merkeze aktarılıyor.',
  'Ücretlendirme işletmenin büyüklüğüne göre değişiyor. En küçük işletmeler temel özellikleri ücret ödemeden kullanabiliyor, birden çok şubesi olanlar ise aylık abonelik alıyor. Şirket, abonelikten vazgeçen işletmenin kayıtlarını dışarı aktarabildiğini belirtiyor.',
  'Ekip, sonraki adımda stok takibini de aynı ekrana eklemeyi planlıyor. Böylece rafta azalan ürün için tedarikçiye sipariş hazırlığı da buradan yapılabilecek. Şirket bu özelliğin önce sınırlı sayıda işletmede deneneceğini, geri bildirimlere göre genişletileceğini aktardı. Deneme süresince destek ekibi işletmeleri düzenli olarak arayacak ve karşılaşılan sorunları kayda geçirecek.',
  'Şirket, müşteri bilgilerinin yalnız ilgili işletme tarafından görülebildiğini ve kayıtların şifrelenerek saklandığını da ekledi. İsteyen işletme sahibi, çalışanlarının hangi bilgilere erişebileceğini tek tek belirleyebiliyor.',
];
const KAYNAK = [
  '{ad} esnafa yönelik yazılımını duyurdu.',
  'Duyuruda, dağınık defterlerin yerini alacak ortak bir listeden söz edildi; mağaza, internet ve telefon kanallarının burada birleştiği anlatıldı.',
  'Kurucular ürünü anlatırken esnafla aylarca konuştuklarını, en büyük derdin yinelenen kayıt olduğunu dile getirdi.',
  'Yazılım tarayıcıda çalışıyor; bağlantı koptuğunda veriler cihazda bekliyor ve sonra eşitleniyor.',
  'Gecikmiş siparişler renkle ayrılıyor, görevliye uyarı düşüyor.',
  'Küçük dükkânlardan temel paket için para alınmıyor, şubeli işletmelere aylık plan sunuluyor.',
  'Planı bırakan müşteri verisini indirebiliyor.',
  'Yol haritasında stok modülü var; ilk olarak az sayıda dükkânda sınanacak, sonuçlara bakılarak yaygınlaştırılacak.',
  'Bu dönemde destek görevlileri dükkânlarla telefonda görüşecek, çıkan aksaklıkları not edecek.',
  'Verilerin şifreli tutulduğu, her işletmenin sadece kendi müşterisini görebildiği vurgulandı.',
  'Yönetici, hangi çalışanın neyi görebileceğine kendisi karar veriyor.',
  'Tanıtımda bir fırın, bir çiçekçi ve bir kırtasiye örnek gösterildi; üçünün de sabah yoğunluğunda zaman kazandığı ileri sürüldü.',
  'Fırıncı, eskiden telefonla gelen siparişi kâğıda yazıp tezgâha astığını, akşam olunca kâğıtların karıştığını anlattı.',
  'Çiçekçi, özel günlerde artan talebi artık önceden görebildiğini söyledi.',
  'Kırtasiye sahibi ise okul açılışlarında kuyruğun kısaldığını savundu.',
  'Kurucular, benzer araçların büyük mağazalar için tasarlandığını, mahalle dükkânlarının ise uzun süredir unutulduğunu düşünüyor.',
  'Ekibin sonraki hedefi, tedarikçilerin de aynı listeye bağlanması.',
];
const kur = (cumleler, ad, ayrac) => cumleler.map((c) => c.replaceAll('{ad}', ad)).join(ayrac);

const akis = (haberler) => `<rss><channel>${haberler
  .map((h, i) => `<item><guid>${h.ad}</guid><title>${h.kaynakBaslik}</title><link>https://haber.example.com/${h.ad.toLowerCase()}</link><description>${h.ad} duyurusu.</description><pubDate>${new Date(Date.now() - (i + 1) * 3_600_000).toUTCString()}</pubDate><content:encoded><![CDATA[<p>${kur(KAYNAK, h.ad, '</p><p>')}</p>]]></content:encoded></item>`)
  .join('')}</channel></rss>`;

// uydurmaRakam: kaynakta olmayan tutar; düzeltme turlarında da kalır, haberi kod kapısı düşürmeli.
function taslak(h) {
  const ek = h.uydurmaRakam ? `\n\nŞirket bu ürün için ${h.uydurmaRakam} milyon dolar harcadı.` : '';
  return {
    ayniOlay: true, uygun: true, neden: '', title: h.baslik, description: `${h.ad} küçük işletmeler için hazırladığı aracı tanıttı.`,
    body: kur(GOVDE, h.ad, '\n\n') + ek, category: 'girisimler', girisim: '', toplanan: 0, paraBirimi: 'TRY', tur: '', yatirimcilar: '', platform: '', hedef: 0, yatirimci: 0,
  };
}

async function model(govde) {
  const s = senaryo();
  if (s.kesinti) {
    kaydet('kesinti');
    return new Response('{"error":{"message":"overloaded"}}', { status: 503 });
  }
  const istem = govde.contents[0].parts.map((p) => p.text).join('');
  const alanlar = govde.generationConfig?.responseSchema?.properties ?? JSON.parse(istem.slice(istem.lastIndexOf('(JSON Schema): ') + 15)).properties;
  const h = s.haberler.find((x) => istem.includes(x.ad));
  const ver = (x) => Response.json({ candidates: [{ content: { parts: [{ text: typeof x === 'string' ? x : JSON.stringify(x) }] } }], usageMetadata: {} });
  if (alanlar.puanlar) {
    kaydet('puan');
    const basliklar = istem.slice(istem.lastIndexOf('Başlıklar:')).match(/^\d+\. .*$/gm) ?? [];
    return ver({ puanlar: basliklar.map((_, nr) => ({ nr, puan: 90 })) });
  }
  if (alanlar.ayni) return ver({ ayni: [] });
  if (alanlar.duzeltmeler) return ver({ duzeltmeler: [] });
  if (alanlar.onay) return ver({ onay: true, sorunlar: [] });
  if (alanlar.ayniOlay || alanlar.body || alanlar.tr) {
    kaydet('taslak', h.ad);
    if (s.asili?.includes(h.ad)) return new Promise(() => setInterval(() => {}, 1000)); // süreç dışarıdan öldürülene kadar yanıt yok
    if (s.bozuk?.includes(h.ad)) return ver('{"title": "yarım');
    return ver(taslak(h));
  }
  kaydet('bilinmeyen', Object.keys(alanlar).join(','));
  throw new Error('sahte model: tanınmayan şema');
}

// Saatin atlamama defteri (mecmua saat/src/haberler.js kurallarıyla): yazildi/elendi kalıcıdır, sayılmaz hata deneme saymaz.
// Dosyada durur, böylece turlar ve öldürülen süreçler arasında yaşar.
const DEFTER = path.join(DIZIN, 'defter.json');
const defterOku = () => (existsSync(DEFTER) ? JSON.parse(readFileSync(DEFTER, 'utf8')) : {});
function defter(islem, govde) {
  const d = defterOku();
  if (islem === 'butce') return { gun: '2026-01-01', cagri: 0, token: 0 };
  if (islem === 'durumlar') return { durumlar: Object.fromEntries(govde.kimlikler.filter((k) => d[k]).map((k) => [k, { durum: d[k].durum, deneme: d[k].deneme }])) };
  if (islem === 'bekleyenler') {
    const acik = Object.entries(d).filter(([, v]) => v.durum === 'bekliyor').slice(0, govde.limit);
    return { haberler: acik.map(([kimlik, v]) => ({ kimlik, yuk: v.yuk, deneme: v.deneme })) };
  }
  for (const k of govde.haberler) {
    if (k.durum === 'yazildi' && !k.slug) throw new Error('yazildi kaydında slug gerekli');
    const o = d[k.kimlik] ?? { deneme: 0 };
    if (o.durum === 'yazildi' || o.durum === 'elendi') continue;
    d[k.kimlik] = { ...o, ...k, yuk: k.yuk ?? o.yuk, deneme: o.deneme + (k.hata && !k.sayilmaz ? 1 : 0) };
  }
  writeFileSync(DEFTER, JSON.stringify(d));
  return { haberler: govde.haberler.length, dagitim: govde.yazilar.length };
}

// Yayın kapısının ikinci okuması (Decisions API): kapi { ad: 'kirmizi' | 'kota' }, ötekiler temiz.
function ikinciOkuma({ input, questions }) {
  const s = senaryo();
  const h = s.haberler.find((x) => input.includes(x.ad));
  kaydet('kapi', h.ad);
  if (s.kapi?.[h.ad] === 'kota') return new Response('{}', { status: 429 });
  const p = s.kapi?.[h.ad] === 'kirmizi' ? 0.97 : 0.01;
  return Response.json({ answers: Object.fromEntries(Object.keys(questions).map((k) => [k, { noul: p }])) });
}

globalThis.fetch = async (adres, secenek = {}) => {
  const url = String(adres?.url ?? adres);
  if (url === 'https://haber.example.com/akis.xml') {
    const { haberler, akistaYok = [] } = senaryo();
    return new Response(akis(haberler.filter((h) => !akistaYok.includes(h.ad))));
  }
  if (url.startsWith('https://generativelanguage.googleapis.com/') && url.endsWith(':generateContent')) return model(JSON.parse(secenek.body));
  if (url === 'https://saat.example.com/motor/kifobu/durum') {
    const { saat } = senaryo();
    if (saat === 'yok') throw new TypeError('fetch failed');
    return Response.json({ durdu: false, ...saat });
  }
  if (url === 'https://generativelanguage.googleapis.com/v1beta/decisions') return ikinciOkuma(JSON.parse(secenek.body));
  const islem = /^https:\/\/saat\.example\.com\/motor\/kifobu\/(butce|durumlar|bekleyenler|kaydet)$/.exec(url)?.[1];
  if (islem) {
    const s = senaryo();
    const govde = secenek.body && JSON.parse(secenek.body);
    if (s.defterYok || (s.defterKesik && govde?.haberler?.some((k) => k.durum !== 'bekliyor'))) return Response.json({ hata: 'sahte' }, { status: 400 });
    return Response.json(defter(islem, govde));
  }
  if (url.startsWith('https://saat.example.com/')) return Response.json({});
  kaydet('bilinmeyen', url);
  throw new TypeError(`sahte ağ: beklenmeyen istek ${url}`);
};
