import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sayfaOku, takipKodlari, yatirimOku } from './yatirimci-dagilimi.ts';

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
<span class="topic">Kampanya Kodu:</span> <span class="detail">TEST01</span>`;

test('sayfaOku: kimlik, alınan yatırım, yatırımcı sayısı, durum', () => {
  assert.deepEqual(sayfaOku(sayfa), { campaignId: 1234, platformToplami: 1_052_175, platformYatirimci: 73, bitti: false });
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
