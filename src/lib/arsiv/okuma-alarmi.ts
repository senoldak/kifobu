/** Bütün kampanyaları okunamayan platformlar; bülten bu satırlarda eski tutarı taşır. Döner: platform başına { ad, hata }. */
export function okumaAlarmlari(okumalar: Array<{ platform: string; hata: string | null }>): Array<{ ad: string; hata: string | null }> {
  const gruplar = new Map<string, Array<string | null>>();
  for (const { platform, hata } of okumalar) gruplar.set(platform, [...(gruplar.get(platform) ?? []), hata]);
  return [...gruplar].map(([platform, hatalar]) => ({
    ad: `bulten-${platform}`,
    hata: hatalar.every(Boolean) ? `${platform}: ${hatalar.length} kampanyanın hiçbiri okunamadı, bülten eski tutarla çıktı: ${hatalar[0]}` : null,
  }));
}
