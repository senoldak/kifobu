import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OKUYUCULAR } from './index.ts';

const oku = (ad: string) => readFileSync(new URL(`./__ornekler__/${ad}`, import.meta.url), 'utf8');
const tur = (platform: string, html: string) => OKUYUCULAR[platform].bilinmeyenKartlar!(html);

// Kayıtlı liste sayfalarındaki bütün kart türleri tanınıyor olmalı: aksi hâlde keşif her gün boşuna uyarır.
const ORNEKLER: Record<string, string> = {
  fonangels: 'fonangels-liste.html',
  trinkfon: 'trinkfon-liste.html',
  ecofolio: 'ecofolio-liste.html',
  fonventure: 'fonventure-liste.html',
  startupburada: 'startupburada-liste.html',
  birikimfon: 'birikimfon-liste.html',
  fongogo: 'fongogo-liste.html',
  fonbulucu: 'fonbulucu-anasayfa-ontalep.html',
};

test('her okuyucu bilinmeyenKartlar() sağlar', () => {
  for (const [ad, o] of Object.entries(OKUYUCULAR)) assert.equal(typeof o.bilinmeyenKartlar, 'function', ad);
});

for (const [platform, dosya] of Object.entries(ORNEKLER)) {
  test(`${platform}: kayıtlı liste sayfasında tanınmayan kart yok`, () => {
    assert.deepEqual(tur(platform, oku(dosya)), []);
  });
}

test('trinkfon: tanınmayan başlık ve bağlantısız aktif kart bildirilir', () => {
  const html =
    '<section aria-labelledby="grid-heading-1"><h2>Gizli Kampanyalar</h2>' +
    '<article><span class="rounded-full">Aktif</span>bağlantı yok</article></section>';
  assert.deepEqual(tur('trinkfon', html), ['Gizli Kampanyalar', 'bağlantısız kart: Aktif']);
});

test('ecofolio: tanınmayan rozet ve bağlantısız aktif kart bildirilir', () => {
  const html =
    '<article><span class="inline-block">Kilitli</span><a href="/kampanyalar/x">x</a></article>' +
    '<article><span class="inline-block">Aktif</span>bağlantı yok</article>';
  assert.deepEqual(tur('ecofolio', html), ['Kilitli', 'bağlantısız kart: Aktif']);
});

test('fonventure: tanınmayan durum ve yalnız ön yatırım bağlantılı kart bildirilir', () => {
  const html =
    '<article class="pl-card" data-status="paused"><span class="pl-badge">Askıda</span><a href="/kampanya/x">x</a></article>' +
    '<article class="pl-card" data-status="pre_demand"><span class="pl-badge">Ön Talepte</span><a href="/kampanya/on-yatirim-yap/x">y</a></article>';
  assert.deepEqual(tur('fonventure', html), ['Askıda', 'bağlantısız kart: Ön Talepte']);
});

test('startupburada: kart taşıyan bölümün tanınmayan başlığı ve bağlantısız kart bildirilir', () => {
  const html =
    '<section><div class="text-default d32">Gizli Kampanyalar</div><div class="card-main"><a href="kampanyalar/x">x</a></div></section>' +
    '<section><div class="text-default d32">Açık</div><div class="card-main">bağlantı yok</div></section>' +
    '<section><div class="text-default d32">Blog</div>kartsız bölüm</section>';
  assert.deepEqual(tur('startupburada', html), ['Gizli Kampanyalar', 'bağlantısız kart: Açık']);
});

test('birikimfon: bağlantısız bitmemiş kart bildirilir, biten kart bildirilmez', () => {
  const html =
    '<section class="project-area"><h2>Projeler</h2>' +
    '<div class="project-item"><h3>Fonlamada</h3></div><div class="project-item"><h3>Fonlandı</h3></div></section>';
  assert.deepEqual(tur('birikimfon', html), ['bağlantısız kart: fonlamada']);
});

test('fongogo: tanınmayan durum ve bölüm başlığı, bağlantısız ön talep kartı bildirilir; afiş sayılmaz', () => {
  const html =
    '<h2 class="h2B">Gizli Startuplar</h2>' +
    '<div class="swiper-slide"><div class="investment-result-tag">KİLİTLİ</div><a href="/campaign/x">x</a></div>' +
    '<div class="swiper-slide"><div class="investment-result-tag">ÖN TALEP</div></div>' +
    '<div class="swiper-slide">yalnız afiş</div>';
  assert.deepEqual(tur('fongogo', html), ['KİLİTLİ', 'Gizli Startuplar', 'bağlantısız kart: ÖN TALEP']);
});

test('fonbulucu: tanınmayan ana sayfa bölümü bildirilir, altbilgi sayılmaz', () => {
  const html =
    '<div class="title">Yatırım Fırsatları</div><a href="/kampanya/ABC">a</a>' +
    '<div class="title">Ön Satış</div><a href="/onsatis/x">b</a>' +
    '<div class="title">Paydaşlarımız</div><footer><div class="title">Bağlantılar</div></footer>';
  assert.deepEqual(tur('fonbulucu', html), ['Ön Satış']);
});
