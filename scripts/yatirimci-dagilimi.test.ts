import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dondurulmus, gecmisKodlari, sayfaOku, takipKodlari, yatirimOku } from './yatirimci-dagilimi.ts';

// Uydurma HTML: platformun biçimini taklit eder, gerçek kayıt içermez.
const sayfa = `<script>var x = { campaignId: 1234 };</script>
<ul>
    <li>Hedeflenen Fonlama</li>
    <li><i class="fas fa-circle"></i></li>
    <li>Alınan Yatırım</li>
</ul>
<ul>
    <li>₺ 2.000.000</li>
    <li><i class="fas fa-circle"></i></li>
    <li>₺ 1.052.175</li>
</ul>
<p><b>73 Yatırımcı Pay Aldı.</b></p>
<span class="topic">Kampanya Durumu:</span> <span class="detail">Fonlamaya Sunuldu</span>
<span class="topic">Kampanya Kodu:</span> <span class="detail">TEST01</span>
<span class="topic">Kampanya Kapanış Tarihi:</span> <span class="detail">4.2.2027</span>
<div><b>3</b> Nitelikli Yatırımcı</div>
<p>"Örnek" kampanyası için 120 yatırımcı toplam 3.400.000TL ön talep bildirmiştir.</p>`;

test('sayfaOku: kimlik, alınan yatırım, yatırımcı sayısı, durum', () => {
  assert.deepEqual(sayfaOku(sayfa), {
    campaignId: 1234,
    platformToplami: 1_052_175,
    platformYatirimci: 73,
    platformNitelikli: 3,
    hedef: 2_000_000,
    bitis: '2027-02-04',
    onTalep: { kisi: 120, tutar: 3_400_000 },
    bitti: false,
  });
  const yalin = sayfaOku(sayfa.replace(/<span class="topic">Kampanya Kapanış[\s\S]*$/, ''));
  assert.deepEqual([yalin.platformNitelikli, yalin.bitis, yalin.onTalep], [null, null, null]);
  assert.equal(sayfaOku(sayfa.replace('Fonlamaya Sunuldu', 'Başarılı')).bitti, true);
});

const parca = (ad: string, tarih: string, tutar: string) => `
<div class="investment-item  showcase">
    <div class="inv-card">
        <div class="inv-title">${ad}</div>
        <div class="inv-date">${tarih}</div>
        <div class="inv-amount">${tutar}</div>
    </div>
</div>`;

test('yatirimOku: gün, saat, tutar, kurumsal bayrağı; ad dönmez', () => {
  const k = yatirimOku(parca('X*** Y***', '05.03.2026 23:59', '₺ 12.500'));
  assert.deepEqual(k, { gun: '2026-03-05', saat: 23, tutar: 12_500, kurumsal: false });
  assert.equal(yatirimOku(parca('X*** Y***', '05.03.2026', '₺ 1')).saat, undefined);
  assert.equal(yatirimOku(parca('Örnek Yatırım Fonu', '05.03.2026 10:00', '₺ 1.000')).kurumsal, true);
});

test('yatirimOku: biçim bozuksa hata verir, yarım özet yazılmaz', () => {
  assert.throws(() => yatirimOku('<div class="inv-title">X</div>'), /okunamadı/);
});

test('takipKodlari: aktif fonbulucu kampanyaları ve sürmekte olan özetler; yakında, öteki platform ve biten özet girmez', () => {
  const takip = {
    kampanyalar: [
      { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/kampanya/AB12CD', durum: 'aktif' },
      { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/kampanya/YK0001', durum: 'yakinda' },
      { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/', durum: 'aktif' },
      { platform: 'fongogo', url: 'https://www.fongogo.com/kampanya/ZZ9999', durum: 'aktif' },
    ],
  };
  assert.deepEqual(takipKodlari(takip, { ES0001: 'suruyor', BT0001: 'bitti', AB12CD: 'suruyor', 'kotu kod': 'suruyor' }), ['AB12CD', 'ES0001']);
});

test('gecmisKodlari: verilen günden sonra başlamış fonbulucu kampanyaları, adres parçası atılır', () => {
  const l = [
    { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/kampanya/TPXZRU', baslangic: '2025-11-04' },
    { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/kampanya/VJ71VD#satis', baslangic: '2025-05-20' },
    { platform: 'fonbulucu', url: 'https://invest.fonbulucu.com/kampanya/ESKI01', baslangic: '2024-12-31' },
    { platform: 'fongogo', url: 'https://x.test/kampanya/BASKA1', baslangic: '2025-06-01' },
    { platform: 'fonbulucu', url: null, baslangic: '2025-06-01' },
  ];
  assert.deepEqual(gecmisKodlari(l, '2025-01-01'), ['TPXZRU', 'VJ71VD']);
});

test('dondurulmus: uyarısız biten özet donar; uyarılı özet bitişten sonra 14 gün yeniden çekilir', () => {
  const simdi = Date.parse('2026-12-30T12:00:00Z');
  const o = (e: object) => ({ durum: 'bitti', uyari: null, bitis: '2026-12-25', ...e });
  assert.equal(dondurulmus(o({}), simdi), true);
  assert.equal(dondurulmus(o({ uyari: 'tutmuyor' }), simdi), false);
  assert.equal(dondurulmus(o({ uyari: 'tutmuyor', bitis: '2026-12-01' }), simdi), true);
  assert.equal(dondurulmus(o({ uyari: 'tutmuyor', bitis: null }), simdi), true);
  assert.equal(dondurulmus(o({ durum: 'suruyor' }), simdi), false);
});
