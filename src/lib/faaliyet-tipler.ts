export interface Kalemler { satis: number|null; brut: number|null; faaliyet: number|null; net: number|null;
  amortisman: number|null; donen: number|null; duran: number|null; netBorc: number|null; ozkaynak: number|null }
export interface Rapor { yil: number; durum: 'bulundu'|'bulunamadi'; url?: string; cari?: Kalemler; onceki?: Kalemler;
  kaynak: 'excel-2023'|'excel-2024'|'pdf'; kontrol?: string[]; sayfalar?: number[] }
export interface Tur { ad: string; ytb?: number; kfp?: number; sermaye?: number; payFiyati?: number; fat?: string /*YYYY-MM-DD*/; url?: string;
  payGrubu?: string; yatirimciSayisi?: number; kbg?: string /*kampanya başlangıç günü, YYYY-MM-DD*/ }
export interface Girisim { ad: string; platform: string; turlar: Tur[]; raporlar: Rapor[]; kampanyaLinkleri?: string[]; tanitim?: string }
