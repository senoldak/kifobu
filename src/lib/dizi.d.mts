import type { ZodNumber, ZodObject, ZodOptional, ZodString } from 'astro/zod';

export const DIZI_KIMLIK: RegExp;
export const diziSemasi: ZodObject<{
  kimlik: ZodString;
  ad: ZodString;
  sira: ZodNumber;
  toplam: ZodOptional<ZodNumber>;
}>;
export function diziYazilari<T extends { id: string; data: { date: Date; dizi?: { kimlik: string; sira: number } } }>(
  post: T,
  adaylar: T[]
): T[];
