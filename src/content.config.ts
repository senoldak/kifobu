import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES, DURUMLAR, PARA_BIRIMLERI } from './lib/site';
import { VARSAYILAN_YAZI_TURU, YAZI_TURLERI } from './lib/yazi-turu';
import { diziSemasi } from './lib/dizi.mjs';

// Düzeltme notları 1 Aralık 2026'dan önce gösterilmez (yapım aşaması, sitelerin resmî açılışı 1 Aralık; sahibinin kararı, 22 Ekim ve 1 Kasım 2026).
// Zincir de bu tarihten önce not yazmaz (mecmua yazi-isleri/guncelleme/icerik.mjs DUZELTME_ACILIS).
const DUZELTME_ACILIS = Date.parse('2026-12-01T00:00:00+03:00');
const duzeltmeKapisi = (v: string | undefined) => (Date.now() < DUZELTME_ACILIS ? undefined : v);
const slugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
const durumlar = Object.keys(DURUMLAR) as [keyof typeof DURUMLAR, ...(keyof typeof DURUMLAR)[]];
const paraBirimleri = Object.keys(PARA_BIRIMLERI) as [string, ...string[]];

const haberler = defineCollection({
  loader: glob({ base: './src/content/haberler', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      // İçerik sonradan düzeltildiyse/güncellendiyse; yoksa değişiklik tarihi olarak yayın tarihi kullanılır.
      updated: z.coerce.date().optional(),
      // Yayından sonra yapılan düzeltmenin notu ("<tarih saat>: <ne düzeltildi>"); boşsa makalede hiçbir şey görünmez.
      // Not `updated`'ı değiştirmez; sahibi elle günceller.
      duzeltme: z.string().min(10).optional().transform(duzeltmeKapisi),
      // Yazı türü (bkz. src/lib/yazi-turu): haber, açıklayıcı ya da referans; yoksa haber. `tur` alanından ayrıdır.
      yaziTuru: z.enum(YAZI_TURLERI).default(VARSAYILAN_YAZI_TURU),
      category: z.enum(slugs),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      author: z.string().default('kifobu'),
      featured: z.boolean().default(false),
      breaking: z.boolean().default(false),
      draft: z.boolean().default(false),
      // Arama motorlarına kapalı (noindex, follow; site haritalarına girmez). Kapsam dışı eski haberler için (bkz. src/lib/indeks.ts).
      noindex: z.boolean().default(false),
      // Kampanya künyesi: doluysa haber tahtada ve künye bandında rakamlarıyla görünür.
      girisim: z.string().optional(),
      platform: z.string().optional(),
      toplanan: z.number().nonnegative().optional(),
      hedef: z.number().positive().optional(),
      yatirimci: z.number().int().nonnegative().optional(),
      durum: z.enum(durumlar).optional(),
      paraBirimi: z.enum(paraBirimleri).default('TRY'),
      tur: z.string().optional(), // yatırım turu: Tohum, Seri A ...
      yatirimcilar: z.string().optional(), // yatırım yapan fonlar / melekler
      // Sentez ve Bilgi Kazanımı (Information Gain)
      why_matters: z.string().optional(),
      key_points: z.array(z.string()).optional(),
      // Botun kullandığı kaynakların şifreli kaydı; sitede gösterilmez (bkz. scripts/bot/gizli.mjs).
      kaynakIzi: z.string().optional(),
      // Resmî kaynaklar (kurum duyurusu, bülten, mevzuat): sayfanın sonundaki "Kaynaklar" bölümünde adıyla ve bağlantısıyla,
      // nofollow'suz. Medya kaynakları burada değil, şifreli izden çözülür (src/lib/kaynaklar.mjs).
      kaynaklar: z.array(z.object({ ad: z.string().min(1), url: z.string().url().startsWith('https://') })).default([]),
      // 'yazi-isleri': yazı işleri zincirinin yazısı (yerleştirme yazar); sayfa sonunda zincir notunu alır (src/lib/yapay-zeka-notu.ts).
      uretim: z.enum(['editor', 'yapay-zeka', 'yazi-isleri']).default('editor'),
      // Rapor dizisi: aynı dizi.kimlik'li yazılar sayfada "Dizi" kutusuyla bağlanır (src/lib/dizi.mjs, haber/DiziKutusu.astro).
      // uretim yazi-isleri ile birlikte gelirse dizi şeffaflık kartı çıkar (src/lib/yapay-zeka-notu.ts).
      dizi: diziSemasi.optional(),
      // Botun verdiği haber değeri (0–100, eşik 55); "Bu haber nasıl hazırlandı" kartında gösterilir. Eski haberlerde yok.
      haberDegeri: z.number().int().min(0).max(100).optional(),
      // Botun dilim derlemesi (tek başına kısa kalan haberler bir yazıda); kart derleme adımlarını gösterir.
      derleme: z.boolean().optional(),
      // Yazı işleri zincirinin kaydı (yayın odası): geri göndermeler adım başına (runder), kaynakla karşılaştırılan iddia
      // (kontrollert) ve yeniden çekilen rakam (hentet). Yalnız sayı; ortak zincir (mecmua onay/yerlestir.mjs kjedeKaydi)
      // yerleştirirken yazar; alan adları dört sitede ortak.
      kjede: z.object({ runder: z.record(z.string(), z.number().int().nonnegative()), kontrollert: z.number().int().nonnegative(), hentet: z.number().int().nonnegative() }).optional(),
    }),
});

export const collections = { haberler };
