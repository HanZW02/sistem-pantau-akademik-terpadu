import { supabase } from '../lib/supabase';
import type {
  ActiveRole,
  Dosen,
  Jadwal,
  Kehadiran,
  Mahasiswa,
  MataKuliah,
  Nilai,
  ParentAccessToken,
  Prodi,
  Ruang,
  SipaduDataBundle,
  TokenAccessLog,
  Ukt,
  User,
} from '../types/sipadu';

const byId = <T extends { id: number }>(rows: T[]): Map<number, T> =>
  new Map(rows.map((r) => [r.id, r]));

export function maskToken(rawToken: string): string {
  if (!rawToken) return '—';
  if (rawToken.length <= 16) return `${rawToken.slice(0, 6)}••••`;
  return `${rawToken.slice(0, 14)}••••${rawToken.slice(-4)}`;
}

export function formatTimestamp(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 Mengambil daftar token dan log akses beserta join mahasiswa & preview token.
 */
export async function fetchTokenData(
  mahasiswaList: Mahasiswa[]
): Promise<{ tokens: ParentAccessToken[]; logs: TokenAccessLog[] }> {
  const [tokenRes, logRes] = await Promise.all([
    supabase.from('parent_access_tokens').select('*').order('id', { ascending: false }),
    supabase.from('token_access_logs').select('*').order('id', { ascending: false }).limit(150),
  ]);

  if (tokenRes.error) throw new Error(`parent_access_tokens: ${tokenRes.error.message}`);
  if (logRes.error) throw new Error(`token_access_logs: ${logRes.error.message}`);

  const mhsMap = byId(mahasiswaList);
  const rawTokens = (tokenRes.data ?? []) as ParentAccessToken[];
  const tokenMap = byId(rawTokens);

  const tokens: ParentAccessToken[] = rawTokens.map((item) => ({
    ...item,
    mahasiswa: mhsMap.get(item.mahasiswa_id),
  }));

  const logs: TokenAccessLog[] = ((logRes.data ?? []) as Omit<TokenAccessLog, 'token_preview'>[]).map(
    (log) => {
      const matchedToken = log.token_id != null ? tokenMap.get(log.token_id) : undefined;
      return {
        ...log,
        user_agent: log.user_agent ?? 'Tidak diketahui',
        token_preview: matchedToken ? maskToken(matchedToken.token) : 'Token tidak dikenal',
      };
    }
  );

  return { tokens, logs };
}

/**
 Mengambil seluruh data SIPADU sesuai role aktif.
 */
export async function fetchSipaduData(
  role: ActiveRole,
  sessionMahasiswaId: number | null
): Promise<SipaduDataBundle> {
  const scoped = role !== 'admin';
  const mhsId = sessionMahasiswaId ?? -1;

  let qMhs = supabase.from('mahasiswa').select('*').order('nama');
  let qNilai = supabase.from('nilai').select('*').order('semester', { ascending: true });
  let qUkt = supabase.from('ukt').select('*').order('semester', { ascending: false });
  let qKehadiran = supabase.from('kehadiran').select('*').order('tanggal', { ascending: false });

  if (scoped) {
    qMhs = qMhs.eq('id', mhsId);
    qNilai = qNilai.eq('mahasiswa_id', mhsId);
    qUkt = qUkt.eq('mahasiswa_id', mhsId);
    qKehadiran = qKehadiran.eq('mahasiswa_id', mhsId);
  }

  const [mhs, mk, dosen, ruang, jadwal, nilai, ukt, prodi, kehadiran] = await Promise.all([
    qMhs,
    supabase.from('mata_kuliah').select('*').order('kode_mk'),
    supabase.from('dosen').select('*').order('nama'),
    supabase.from('ruang').select('*').order('kode_ruang'),
    supabase.from('jadwal').select('*').order('id'),
    qNilai,
    qUkt,
    supabase.from('prodi').select('*').order('kode'),
    qKehadiran,
  ]);

  const checks: [string, { error: { message: string } | null }][] = [
    ['mahasiswa', mhs],
    ['mata_kuliah', mk],
    ['dosen', dosen],
    ['ruang', ruang],
    ['jadwal', jadwal],
    ['nilai', nilai],
    ['ukt', ukt],
    ['prodi', prodi],
    ['kehadiran', kehadiran],
  ];

  for (const [tableName, res] of checks) {
    if (res.error) throw new Error(`${tableName}: ${res.error.message}`);
  }

  const mahasiswaList = (mhs.data ?? []) as Mahasiswa[];
  const mataKuliahList = (mk.data ?? []) as MataKuliah[];
  const dosenList = (dosen.data ?? []) as Dosen[];
  const ruangList = (ruang.data ?? []) as Ruang[];
  const prodiList = (prodi.data ?? []) as Prodi[];

  const mkMap = byId(mataKuliahList);
  const dosenMap = byId(dosenList);
  const ruangMap = byId(ruangList);

  const jadwalList: Jadwal[] = ((jadwal.data ?? []) as Jadwal[]).map((j) => ({
    ...j,
    mata_kuliah: mkMap.get(j.mata_kuliah_id),
    dosen: dosenMap.get(j.dosen_id),
    ruang: ruangMap.get(j.ruang_id),
  }));
  const jadwalMap = byId(jadwalList);

  const nilaiList: Nilai[] = ((nilai.data ?? []) as Record<string, unknown>[]).map((row) => {
    const nilaiTugas = Number(row.nilai_tugas ?? 0);
    const nilaiUts = Number(row.nilai_uts ?? 0);
    const nilaiUas = Number(row.nilai_uas ?? 0);
    const nilaiAngka =
      row.nilai_angka !== undefined && row.nilai_angka !== null
        ? Number(row.nilai_angka)
        : Math.round((nilaiTugas * 0.3 + nilaiUts * 0.3 + nilaiUas * 0.4) * 10) / 10;
    const nilaiAkhir = String(row.nilai_akhir ?? row.nilai_huruf ?? '-');

    return {
      id: Number(row.id),
      mahasiswa_id: Number(row.mahasiswa_id),
      mata_kuliah_id: Number(row.mata_kuliah_id),
      mata_kuliah: mkMap.get(Number(row.mata_kuliah_id)),
      semester: Number(row.semester),
      nilai_tugas: nilaiTugas,
      nilai_uts: nilaiUts,
      nilai_uas: nilaiUas,
      nilai_akhir: nilaiAkhir,
      bobot: Number(row.bobot ?? 0),
      status_lulus: Boolean(row.status_lulus ?? true),
      nilai_angka: nilaiAngka,
      nilai_huruf: nilaiAkhir,
      tahun_ajaran: row.tahun_ajaran ? String(row.tahun_ajaran) : undefined,
    };
  });

  const kehadiranList: Kehadiran[] = ((kehadiran.data ?? []) as Kehadiran[]).map((k) => ({
    ...k,
    mata_kuliah_nama: jadwalMap.get(k.jadwal_id)?.mata_kuliah?.nama_mk,
  }));

  const uktList: Ukt[] = ((ukt.data ?? []) as Ukt[]).map((u) => ({
    ...u,
    jumlah: Number(u.jumlah ?? 0),
  }));

  let tokens: ParentAccessToken[] = [];
  let tokenLogs: TokenAccessLog[] = [];
  let userList: User[] = [];

  if (!scoped) {
    const [tokenData, usersRes] = await Promise.all([
      fetchTokenData(mahasiswaList),
      supabase.from('users').select('id, username, role, created_at').order('id'),
    ]);
    if (usersRes.error) throw new Error(`users: ${usersRes.error.message}`);

    tokens = tokenData.tokens;
    tokenLogs = tokenData.logs;
    userList = (usersRes.data ?? []) as User[];
  }

  return {
    mahasiswaList,
    prodiList,
    dosenList,
    ruangList,
    mataKuliahList,
    jadwalList,
    nilaiList,
    kehadiranList,
    uktList,
    tokens,
    tokenLogs,
    userList,
  };
}