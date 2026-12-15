import type { Jadwal, Kehadiran, Nilai, Ukt } from '../types/sipadu';

// Syarat kelulusan S1 (belum ada kolomnya di database)
export const TARGET_SKS = 144;

export const num = (v: unknown) => Number(v) || 0;
export const rupiah = (v: unknown) => `Rp ${num(v).toLocaleString('id-ID')}`;
export const fmt = (v: number | null) => (v === null ? '—' : v.toFixed(2));

export const sksOf = (n: Nilai) => num(n.mata_kuliah?.sks);
export const mutuOf = (n: Nilai) => num(n.bobot) * sksOf(n);
export const ipsOf = (rows: Nilai[]): number | null => {
  const sks = rows.reduce((a, n) => a + sksOf(n), 0);
  return sks > 0 ? rows.reduce((a, n) => a + mutuOf(n), 0) / sks : null;
};

// IPS per semester + IPK kumulatif sampai semester itu (untuk grafik)
export function buildSemesterGpa(nilaiList: Nilai[]) {
  return Array.from(new Set(nilaiList.map((n) => n.semester)))
    .sort((a, b) => a - b)
    .flatMap((s) => {
      const rows = nilaiList.filter((n) => n.semester === s);
      const ips = ipsOf(rows);
      const ipk = ipsOf(nilaiList.filter((n) => n.semester <= s));
      if (ips === null || ipk === null) return [];
      return [{ semester: `Sem ${s}`, ips, ipk, sks: rows.reduce((a, n) => a + sksOf(n), 0) }];
    });
}

// Ringkasan presensi: persentase = jumlah "hadir" dibagi total pertemuan
export function buildAttendance(kehadiranList: Kehadiran[], jadwalList: Jadwal[]) {
  const count = (rows: Kehadiran[], st: Kehadiran['status']) => rows.filter((k) => k.status === st).length;
  const pct = (h: number, t: number) => (t > 0 ? Math.round((h / t) * 100) : 0);
  const groups = new Map<string, Kehadiran[]>();
  kehadiranList.forEach((k) => {
    const nama =
      jadwalList.find((j) => j.id === k.jadwal_id)?.mata_kuliah?.nama_mk ??
      k.mata_kuliah_nama ??
      `Jadwal #${k.jadwal_id}`;
    groups.set(nama, [...(groups.get(nama) ?? []), k]);
  });
  const hadir = count(kehadiranList, 'hadir');
  return {
    totalPertemuan: kehadiranList.length,
    hadir,
    sakit: count(kehadiranList, 'sakit'),
    izin: count(kehadiranList, 'izin'),
    alfa: count(kehadiranList, 'alfa'),
    persentase: pct(hadir, kehadiranList.length),
    perMataKuliah: Array.from(groups, ([nama_mk, rows]) => {
      const h = count(rows, 'hadir');
      return { nama_mk, hadir: h, total: rows.length, persentase: pct(h, rows.length) };
    }),
  };
}

export const UKT_STYLE: Record<
  Ukt['status'],
  { label: string; box: string; head: string; amount: string; sub: string; badge: string }
> = {
  lunas: {
    label: 'LUNAS',
    box: 'bg-emerald-50 border-emerald-200',
    head: 'text-emerald-800',
    amount: 'text-emerald-950',
    sub: 'text-emerald-800',
    badge: 'bg-emerald-600 text-white',
  },
  cicilan: {
    label: 'CICILAN',
    box: 'bg-amber-50 border-amber-200',
    head: 'text-amber-800',
    amount: 'text-amber-950',
    sub: 'text-amber-800',
    badge: 'bg-amber-600 text-white',
  },
  belum_bayar: {
    label: 'BELUM BAYAR',
    box: 'bg-red-50 border-red-200',
    head: 'text-red-800',
    amount: 'text-red-950',
    sub: 'text-red-800',
    badge: 'bg-red-600 text-white',
  },
};