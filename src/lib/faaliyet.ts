import type { Girisim, Kalemler, Rapor, Tur } from './faaliyet-tipler.ts';
import { asagiKes, yuzdeKesik } from './kimlik.ts';
import { slugTr } from './konular.ts';

export type KalemAnahtari = keyof Kalemler | 'favok' | 'toplam';

export const KALEMLER: { anahtar: KalemAnahtari; ad: string; bolum: 'gelir' | 'bilanco' }[] = [
  { anahtar: 'satis', ad: 'Satışlar', bolum: 'gelir' },
  { anahtar: 'brut', ad: 'Brüt kâr', bolum: 'gelir' },
  { anahtar: 'favok', ad: 'FAVÖK', bolum: 'gelir' },
  { anahtar: 'faaliyet', ad: 'Faaliyet kârı', bolum: 'gelir' },
  { anahtar: 'net', ad: 'Net kâr', bolum: 'gelir' },
  { anahtar: 'donen', ad: 'Dönen varlıklar', bolum: 'bilanco' },
  { anahtar: 'duran', ad: 'Duran varlıklar', bolum: 'bilanco' },
  { anahtar: 'toplam', ad: 'Toplam varlıklar', bolum: 'bilanco' },
  { anahtar: 'netBorc', ad: 'Net borç', bolum: 'bilanco' },
  { anahtar: 'ozkaynak', ad: 'Özkaynaklar', bolum: 'bilanco' },
];

const KAR_KALEMLERI: KalemAnahtari[] = ['brut', 'favok', 'faaliyet', 'net'];

const sayi = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

/** Binlik noktalı, iki ondalık, kesilerek; işaretsiz. */
function ondalik2(n: number): string {
  const [tam, kes] = Math.abs(asagiKes(n, 2)).toFixed(2).split('.');
  return `${tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${kes}`;
}

const kurusa = (x: number): number => Math.round(x * 100) / 100;

export function kalemDegeri(k: Kalemler | undefined, a: KalemAnahtari): number | null {
  if (!k) return null;
  if (a === 'favok') return sayi(k.faaliyet) && sayi(k.amortisman) ? kurusa(k.faaliyet + k.amortisman) : null;
  if (a === 'toplam') return sayi(k.donen) && sayi(k.duran) ? kurusa(k.donen + k.duran) : null;
  const v = k[a];
  return sayi(v) ? v : null;
}

export interface Degisim { metin: string; yon: 'art' | 'az' | 'yok' }

function yuzdeli(eski: number, yeni: number): Degisim {
  const p = ((yeni - eski) / eski) * 100;
  const kesik = asagiKes(p, 2);
  if (kesik === 0) return { metin: '%0,00', yon: 'yok' };
  return { metin: `${kesik > 0 ? '+' : '-'}%${ondalik2(p)}`, yon: kesik > 0 ? 'art' : 'az' };
}

export function degisim(eski: number | null, yeni: number | null, a: KalemAnahtari): Degisim {
  if (!sayi(eski) || !sayi(yeni)) return { metin: '—', yon: 'yok' };
  if (eski === 0) return { metin: 'önceki yıl yok', yon: 'yok' };
  const kar = KAR_KALEMLERI.includes(a);
  if (a === 'netBorc' && eski < 0 && yeni < 0) {
    const p = ((Math.abs(yeni) - Math.abs(eski)) / Math.abs(eski)) * 100;
    const kesik = asagiKes(p, 2);
    if (kesik === 0) return { metin: 'net nakit %0,00', yon: 'yok' };
    return { metin: `net nakit ${kesik > 0 ? '+' : '-'}%${ondalik2(p)}`, yon: kesik > 0 ? 'art' : 'az' };
  }
  if (a === 'netBorc') {
    if (eski > 0 && yeni < 0) return { metin: 'net borçtan net nakde geçti', yon: 'art' };
    if (eski < 0 && yeni > 0) return { metin: 'net nakitten net borca geçti', yon: 'az' };
    if (eski > 0) {
      const d = yuzdeli(eski, yeni);
      return { metin: d.metin, yon: d.yon === 'art' ? 'az' : d.yon === 'az' ? 'art' : 'yok' };
    }
  }
  if (eski > 0) {
    if (yeni < 0) {
      return kar
        ? { metin: 'kârdan zarara geçti', yon: 'az' }
        : { metin: 'eksiye döndü', yon: 'az' };
    }
    return yuzdeli(eski, yeni);
  }
  if (yeni > 0) {
    return kar
      ? { metin: 'zarardan kâra geçti', yon: 'art' }
      : { metin: 'artıya döndü', yon: 'art' };
  }
  if (yeni === eski) return { metin: 'değişmedi', yon: 'yok' };
  if (yeni > eski) return { metin: kar ? 'zarar küçüldü' : 'negatif değer küçüldü', yon: 'art' };
  return { metin: kar ? 'zarar büyüdü' : 'negatif değer büyüdü', yon: 'az' };
}

export function milyonMetin(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const isaret = n < 0 ? '-' : '';
  const m = Math.abs(n);
  if (m < 1_000_000) return `${isaret}${Math.floor(m / 1000)} bin TL`;
  return `${isaret}${ondalik2(m / 1_000_000)} milyon TL`;
}

export function girisimSlug(g: Girisim): string { return slugTr(g.ad); }

export function sonRapor(g: Girisim): Rapor | undefined {
  return g.raporlar.filter((r) => r.cari).sort((x, y) => y.yil - x.yil)[0];
}

function ilkFat(g: Girisim): string | undefined {
  return g.turlar.map((t) => t.fat).filter((f): f is string => !!f).sort()[0];
}

export interface TopluSatir {
  g: Girisim; r: Rapor; satis: number | null; satisDegisim: Degisim; net: number | null; netMarj: string;
  ozkaynak: number | null; netBorc: number | null; ytb: number | null; carpan: string;
}

export function topluTablo(liste: Girisim[]): TopluSatir[] {
  const satirlar: TopluSatir[] = [];
  for (const g of liste) {
    const r = sonRapor(g);
    if (!r) continue;
    const satis = kalemDegeri(r.cari, 'satis');
    const net = kalemDegeri(r.cari, 'net');
    const ytbDeger = [...g.turlar].reverse().find((t) => sayi(t.ytb))?.ytb;
    const ytb = sayi(ytbDeger) ? ytbDeger : null;
    satirlar.push({
      g, r, satis,
      satisDegisim: degisim(kalemDegeri(r.onceki, 'satis'), satis, 'satis'),
      net,
      netMarj: sayi(net) && sayi(satis) && satis > 0 ? yuzdeKesik((net / satis) * 100) : '—',
      ozkaynak: kalemDegeri(r.cari, 'ozkaynak'),
      netBorc: kalemDegeri(r.cari, 'netBorc'),
      ytb,
      carpan: sayi(ytb) && sayi(satis) && satis > 0 ? `${ondalik2(ytb / satis)}x` : '—',
    });
  }
  return satirlar.sort((x, y) => (y.satis ?? -Infinity) - (x.satis ?? -Infinity));
}

export interface KarneSatiri { platform: string; yil: number; bulundu: number; beklenen: number; oran: string }

function beklenir(g: Girisim, yil: number): boolean {
  if (!g.raporlar.some((r) => r.yil === yil)) return false;
  const fat = ilkFat(g);
  return !fat || fat <= `${yil}-12-31`;
}

export function platformKarnesi(liste: Girisim[], yil: number): KarneSatiri[] {
  const harita = new Map<string, { bulundu: number; beklenen: number }>();
  for (const g of liste) {
    if (!beklenir(g, yil)) continue;
    const s = harita.get(g.platform) ?? { bulundu: 0, beklenen: 0 };
    s.beklenen += 1;
    if (g.raporlar.some((r) => r.yil === yil && r.durum === 'bulundu')) s.bulundu += 1;
    harita.set(g.platform, s);
  }
  return [...harita.entries()]
    .map(([platform, s]) => ({
      platform, yil, ...s,
      oran: s.beklenen > 0 ? yuzdeKesik((s.bulundu / s.beklenen) * 100) : '—',
    }))
    .sort((a, b) => b.beklenen - a.beklenen || a.platform.localeCompare(b.platform, 'tr'));
}

function tamAy(fat: string, bugun: Date): number {
  const [y, m, d] = fat.split('-').map(Number);
  let ay = (bugun.getFullYear() - y) * 12 + (bugun.getMonth() + 1 - m);
  if (bugun.getDate() < d) ay -= 1;
  return Math.max(0, ay);
}

export function bulunamayanlar(liste: Girisim[], yil: number, bugun: Date = new Date()): { g: Girisim; fat?: string; ay: number | null }[] {
  const sonuc: { g: Girisim; fat?: string; ay: number | null }[] = [];
  for (const g of liste) {
    if (!beklenir(g, yil)) continue;
    if (g.raporlar.some((r) => r.yil === yil && r.durum === 'bulundu')) continue;
    const fat = ilkFat(g);
    sonuc.push({ g, fat, ay: fat ? tamAy(fat, bugun) : null });
  }
  return sonuc;
}

export function payFiyatiKontrol(t: Tur): { gosterilen: number | null; tutmuyor: boolean } {
  const gosterilen = sayi(t.payFiyati) ? t.payFiyati : null;
  if (gosterilen === null || gosterilen === 0 || !sayi(t.ytb) || !sayi(t.sermaye) || t.sermaye <= 0) {
    return { gosterilen, tutmuyor: false };
  }
  return { gosterilen, tutmuyor: Math.abs(t.ytb / t.sermaye - gosterilen) / gosterilen > 0.01 };
}

function tarihMetni(fat: string): string {
  const [y, m, d] = fat.split('-');
  return `${d}.${m}.${y}`;
}

export function haberMetni(g: Girisim, r: Rapor): { baslik: string; govde: string } {
  const baslik = `${g.ad} ${r.yil} YILI FAALİYET RAPORUNU YAYIMLADI`.toLocaleUpperCase('tr');
  const fat = ilkFat(g);
  const c: string[] = [];
  c.push(fat
    ? `${g.platform} üzerinden ${tarihMetni(fat)} tarihinde fon aktarımı yapılan ${g.ad}, ${r.yil} yılı faaliyet raporunu yayımladı.`
    : `${g.platform} üzerinden fonlanan ${g.ad}, ${r.yil} yılı faaliyet raporunu yayımladı.`);

  const p = r.yil - 1;
  const satisE = kalemDegeri(r.onceki, 'satis');
  const satisY = kalemDegeri(r.cari, 'satis');
  if (sayi(satisY)) {
    c.push(sayi(satisE)
      ? `Raporda satışlar ${p}'te ${milyonMetin(satisE)}, ${r.yil}'te ${milyonMetin(satisY)}.`
      : `Raporda ${r.yil} satışları ${milyonMetin(satisY)}.`);
  }

  const netE = kalemDegeri(r.onceki, 'net');
  const netY = kalemDegeri(r.cari, 'net');
  if (sayi(netY)) {
    if (!sayi(netE)) {
      c.push(`${r.yil} net ${netY < 0 ? 'zararı' : 'kârı'} ${milyonMetin(Math.abs(netY))}.`);
    } else if (netE < 0 && netY > 0) {
      c.push(`${milyonMetin(-netE)} net zarardan ${r.yil}'te ${milyonMetin(netY)} net kâra geçti.`);
    } else if (netE > 0 && netY < 0) {
      c.push(`${milyonMetin(netE)} net kârdan ${r.yil}'te ${milyonMetin(-netY)} net zarara geçti.`);
    } else if (netE > 0 && netY > 0) {
      c.push(`Net kâr ${p}'te ${milyonMetin(netE)}'den ${r.yil}'te ${milyonMetin(netY)}'ye ${netY >= netE ? 'yükseldi' : 'düştü'}.`);
    } else if (netE < 0 && netY < 0) {
      c.push(`Net zarar ${p}'te ${milyonMetin(-netE)}'den ${r.yil}'te ${milyonMetin(-netY)}'ye ${-netY >= -netE ? 'çıktı' : 'indi'}.`);
    }
  }

  const ozE = kalemDegeri(r.onceki, 'ozkaynak');
  const ozY = kalemDegeri(r.cari, 'ozkaynak');
  if (sayi(ozE) && sayi(ozY) && ozE > 0 && ozY >= 0) {
    c.push(`Özkaynaklar ${p} sonunda ${milyonMetin(ozE)}'den ${r.yil} sonunda ${milyonMetin(ozY)}'ye ${ozY >= ozE ? 'çıktı' : 'indi'} (${degisim(ozE, ozY, 'ozkaynak').metin}).`);
  } else if (sayi(ozE) && sayi(ozY) && ozE > 0 && ozY < 0) {
    c.push(`Özkaynaklar ${milyonMetin(ozE)}'den eksi ${milyonMetin(-ozY)}'ye indi.`);
  } else if (sayi(ozE) && sayi(ozY) && ozE < 0 && ozY > 0) {
    c.push(`Özkaynaklar eksi ${milyonMetin(-ozE)}'den ${milyonMetin(ozY)}'ye çıktı.`);
  }

  const borc = kalemDegeri(r.cari, 'netBorc');
  if (sayi(borc) && borc < 0) {
    c.push(`Yıl sonunda nakit ve menkul kıymetleri mali borçlarını ${milyonMetin(-borc)} aşıyor.`);
  }
  return { baslik, govde: c.join(' ') };
}
