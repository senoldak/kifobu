// Faaliyet raporu sayfalarının ortak yazım yardımcıları (saf; faaliyet.ts'e dokunmaz).
import { asagiKes } from './kimlik.ts';

const grupla = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** "₺69,04 mn": milyon TL, iki ondalık, kesilerek; eksi işareti önde. Sayı yoksa "—". */
export function milyonKisa(n: number | null | undefined): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
  const k = asagiKes(n / 1_000_000, 2);
  const [tam, kes] = Math.abs(k).toFixed(2).split('.');
  return `${k < 0 ? '-' : ''}₺${grupla(tam)},${kes} mn`;
}

/** "₺7,30": iki ondalık (MKK fiyatı olduğu gibi). */
export function paraOndalik(n: number | null | undefined): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
  const [tam, kes] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}₺${grupla(tam)},${kes}`;
}

/** YYYY-MM-DD -> DD.MM.YYYY */
export function tarihKisa(t: string | undefined): string {
  return t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : '—';
}
