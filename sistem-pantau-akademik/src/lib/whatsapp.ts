import type { Dosen } from '../types/sipadu';

// Dosen + nomor WhatsApp (kolom no_wa di tabel dosen)
export type DosenKontak = Dosen & { no_wa?: string | null };

// Kolom mahasiswa.dosen_pa berisi nama dosen, jadi dicocokkan lewat nama
// (huruf besar-kecil dan spasi di pinggir diabaikan)
export function findDosenPa(dosenList: DosenKontak[], namaPa?: string | null) {
  const key = (namaPa ?? '').trim().toLowerCase();
  return key ? dosenList.find((d) => d.nama.trim().toLowerCase() === key) : undefined;
}

// Tautan WhatsApp. Nomor dinormalkan ke format internasional tanpa tanda +
// (08xxx -> 628xxx, 8xxx -> 628xxx, 62xxx dibiarkan)
export function waLink(noWa: string | null | undefined, text?: string): string | null {
  let digits = (noWa ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  else if (digits.startsWith('8')) digits = '62' + digits;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}