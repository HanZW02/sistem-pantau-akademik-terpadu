import { supabase } from '../lib/supabase';
import type { NilaiHuruf } from '../types/sipadu';

export type CsvEntityType =
  | 'prodi'
  | 'dosen'
  | 'ruang'
  | 'mata_kuliah'
  | 'mahasiswa'
  | 'jadwal'
  | 'nilai'
  | 'kehadiran'
  | 'ukt';

export type DuplicateMode = 'skip' | 'update';

export interface CsvEntityConfig {
  key: CsvEntityType;
  order: number;
  label: string;
  group: 'master' | 'operasional';
  description: string;
  requiredColumns: string[];
  optionalColumns: string[];
  exampleRow: Record<string, string>;
}

export interface ParsedCsvPreviewRow {
  rowNumber: number;
  raw: Record<string, string>;
  payload: Record<string, unknown> | null;
  naturalKey: string;
  existingId: number | null;
  extraPassword?: string;
  errors: string[];
  status: 'valid_new' | 'valid_duplicate' | 'error';
}

export interface CsvValidationResult {
  headers: string[];
  missingColumns: string[];
  rows: ParsedCsvPreviewRow[];
  summary: {
    total: number;
    validNew: number;
    validDuplicate: number;
    invalid: number;
  };
}

export interface CsvImportExecutionResult {
  inserted: number;
  updated: number;
  skipped: number;
  usersCreated: number;
  failed: number;
  errors: string[];
}

export const CSV_ENTITY_CONFIGS: CsvEntityConfig[] = [
  {
    key: 'prodi',
    order: 1,
    label: 'Prodi',
    group: 'master',
    description: 'Data master program studi (ENT-02). Impor lebih dulu sebelum mahasiswa.',
    requiredColumns: ['kode', 'nama'],
    optionalColumns: [],
    exampleRow: { kode: 'TI', nama: 'Teknik Informatika' },
  },
  {
    key: 'dosen',
    order: 2,
    label: 'Dosen',
    group: 'master',
    description: 'Data master dosen pengampu (ENT-03). Digunakan sebagai acuan jadwal.',
    requiredColumns: ['nidn', 'nama'],
    optionalColumns: [],
    exampleRow: { nidn: '0012048501', nama: 'Dr. Dewi Khairani, M.Sc.' },
  },
  {
    key: 'ruang',
    order: 3,
    label: 'Ruang',
    group: 'master',
    description: 'Data master ruang kelas (ENT-04). Digunakan sebagai acuan jadwal.',
    requiredColumns: ['kode_ruang', 'gedung', 'kapasitas'],
    optionalColumns: [],
    exampleRow: { kode_ruang: 'R-301', gedung: 'FST Lantai 3', kapasitas: '40' },
  },
  {
    key: 'mata_kuliah',
    order: 4,
    label: 'Mata Kuliah',
    group: 'master',
    description: 'Data master mata kuliah & bobot SKS (ENT-05). Acuan jadwal dan nilai.',
    requiredColumns: ['kode_mk', 'nama_mk', 'sks'],
    optionalColumns: [],
    exampleRow: { kode_mk: 'TIF301', nama_mk: 'Rekayasa Perangkat Lunak', sks: '3' },
  },
  {
    key: 'mahasiswa',
    order: 5,
    label: 'Mahasiswa',
    group: 'operasional',
    description: 'Data mahasiswa dari prodi (ENT-06). Dapat sekaligus membuat akun login di tabel users.',
    requiredColumns: ['nim', 'nama', 'kode_prodi', 'angkatan'],
    optionalColumns: ['status', 'dosen_pa', 'password'],
    exampleRow: {
      nim: '1251420099',
      nama: 'Budi Santoso',
      kode_prodi: 'TI',
      angkatan: '2025',
      status: 'aktif',
      dosen_pa: 'Dr. Dewi Khairani, M.Sc.',
      password: '',
    },
  },
  {
    key: 'jadwal',
    order: 6,
    label: 'Jadwal Kuliah',
    group: 'operasional',
    description: 'Jadwal perkuliahan (ENT-07). Relasi MK, dosen, dan ruang otomatis dipetakan.',
    requiredColumns: ['kode_mk', 'nidn_dosen', 'kode_ruang', 'hari', 'jam_mulai', 'jam_selesai', 'kelas'],
    optionalColumns: [],
    exampleRow: {
      kode_mk: 'TIF301',
      nidn_dosen: '0012048501',
      kode_ruang: 'R-301',
      hari: 'Senin',
      jam_mulai: '08:00',
      jam_selesai: '10:30',
      kelas: '3A',
    },
  },
  {
    key: 'nilai',
    order: 7,
    label: 'Nilai Akademik',
    group: 'operasional',
    description: 'Nilai tugas, UTS, UAS (ENT-08). Nilai huruf, bobot, & status lulus dihitung otomatis jika dikosongkan.',
    requiredColumns: ['nim', 'kode_mk', 'semester', 'nilai_tugas', 'nilai_uts', 'nilai_uas'],
    optionalColumns: ['nilai_akhir', 'bobot', 'status_lulus'],
    exampleRow: {
      nim: '1251420099',
      kode_mk: 'TIF301',
      semester: '3',
      nilai_tugas: '88',
      nilai_uts: '85',
      nilai_uas: '90',
      nilai_akhir: '',
      bobot: '',
      status_lulus: '',
    },
  },
  {
    key: 'kehadiran',
    order: 8,
    label: 'Kehadiran',
    group: 'operasional',
    description: 'Rekap presensi per pertemuan (ENT-09). Jadwal otomatis dicocokkan dari kode_mk + kelas.',
    requiredColumns: ['nim', 'kode_mk', 'kelas', 'pertemuan_ke', 'tanggal', 'status'],
    optionalColumns: [],
    exampleRow: {
      nim: '1251420099',
      kode_mk: 'TIF301',
      kelas: '3A',
      pertemuan_ke: '1',
      tanggal: '2026-09-07',
      status: 'hadir',
    },
  },
  {
    key: 'ukt',
    order: 9,
    label: 'Status UKT',
    group: 'operasional',
    description: 'Tagihan & status pembayaran UKT mahasiswa (ENT-10).',
    requiredColumns: ['nim', 'semester', 'tahun_ajaran', 'jumlah', 'status', 'jatuh_tempo'],
    optionalColumns: ['tanggal_bayar', 'metode_pembayaran'],
    exampleRow: {
      nim: '1251420099',
      semester: '3',
      tahun_ajaran: '2026/2027',
      jumlah: '5500000',
      status: 'lunas',
      jatuh_tempo: '2026-08-31',
      tanggal_bayar: '2026-08-20',
      metode_pembayaran: 'Virtual Account',
    },
  },
];

export function getEntityConfig(entity: CsvEntityType): CsvEntityConfig {
  const found = CSV_ENTITY_CONFIGS.find((c) => c.key === entity);
  if (!found) throw new Error(`Konfigurasi entitas "${entity}" tidak ditemukan.`);
  return found;
}

// =============================================
// 1. Parser CSV (RFC-4180 + auto-detect , atau ;)
// =============================================

function detectDelimiter(headerLine: string): ',' | ';' {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;

  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas++;
      if (ch === ';') semicolons++;
    }
  }
  return semicolons > commas ? ';' : ',';
}

function parseCsvMatrix(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const firstNewline = cleaned.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? cleaned : cleaned.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) matrix.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) matrix.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== '')) matrix.push(row);

  return matrix;
}

export function parseCsvText(text: string): { headers: string[]; records: Record<string, string>[] } {
  const matrix = parseCsvMatrix(text);
  if (matrix.length === 0) return { headers: [], records: [] };

  const headers = matrix[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const records: Record<string, string>[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const values = matrix[i];
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = (values[idx] ?? '').trim();
    });
    records.push(record);
  }

  return { headers, records };
}

// =============================================
// 2. Generator & Download Template CSV
// =============================================

function escapeCsvCell(value: string): string {
  if (/[",\n\r;]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadCsvTemplate(entity: CsvEntityType): void {
  const config = getEntityConfig(entity);
  const allColumns = [...config.requiredColumns, ...config.optionalColumns];
  const headerLine = allColumns.join(',');
  const exampleLine = allColumns.map((col) => escapeCsvCell(config.exampleRow[col] ?? '')).join(',');
  const csvContent = `\uFEFF${headerLine}\n${exampleLine}\n`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `template_${entity}_sipadu.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// =============================================
// 3. Helper Validasi Format & Konversi Nilai
// =============================================

const GRADE_BOBOT_MAP: Record<NilaiHuruf, number> = {
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  D: 1.0,
  E: 0.0,
};

function computeGradeFromScore(score: number): { huruf: NilaiHuruf; bobot: number } {
  if (score >= 85) return { huruf: 'A', bobot: 4.0 };
  if (score >= 80) return { huruf: 'A-', bobot: 3.7 };
  if (score >= 75) return { huruf: 'B+', bobot: 3.3 };
  if (score >= 70) return { huruf: 'B', bobot: 3.0 };
  if (score >= 65) return { huruf: 'B-', bobot: 2.7 };
  if (score >= 60) return { huruf: 'C+', bobot: 2.3 };
  if (score >= 55) return { huruf: 'C', bobot: 2.0 };
  if (score >= 45) return { huruf: 'D', bobot: 1.0 };
  return { huruf: 'E', bobot: 0.0 };
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
}

function normalizeTime(val: string): string | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(val.trim());
  if (!match) return null;
  const hh = match[1].padStart(2, '0');
  const mm = match[2];
  const ss = match[3] ?? '00';
  return `${hh}:${mm}:${ss}`;
}

function parseOptionalBoolean(val: string): boolean | null {
  const normalized = val.trim().toLowerCase();
  if (!normalized) return null;
  if (['true', '1', 'ya', 'yes', 'lulus'].includes(normalized)) return true;
  if (['false', '0', 'tidak', 'no', 'tidak_lulus'].includes(normalized)) return false;
  return null;
}

function parseFiniteNumber(val: string): number | null {
  if (!val.trim()) return null;
  const num = Number(val.replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

// =============================================
// 4. Validasi & Resolusi Relasi dari Supabase
// =============================================

interface LookupMaps {
  prodiByKode: Map<string, number>;
  dosenByNidn: Map<string, number>;
  ruangByKode: Map<string, number>;
  mkByKode: Map<string, number>;
  mkKodeById: Map<number, string>;
  mhsByNim: Map<string, number>;
  jadwalByMkKelas: Map<string, number>;
  existingByNaturalKey: Map<string, number>;
}

async function fetchLookupMaps(entity: CsvEntityType): Promise<LookupMaps> {
  const maps: LookupMaps = {
    prodiByKode: new Map(),
    dosenByNidn: new Map(),
    ruangByKode: new Map(),
    mkByKode: new Map(),
    mkKodeById: new Map(),
    mhsByNim: new Map(),
    jadwalByMkKelas: new Map(),
    existingByNaturalKey: new Map(),
  };

  const needProdi = entity === 'prodi' || entity === 'mahasiswa';
  const needDosen = entity === 'dosen' || entity === 'jadwal';
  const needRuang = entity === 'ruang' || entity === 'jadwal';
  const needMk =
    entity === 'mata_kuliah' || entity === 'jadwal' || entity === 'nilai' || entity === 'kehadiran';
  const needMhs =
    entity === 'mahasiswa' || entity === 'nilai' || entity === 'kehadiran' || entity === 'ukt';
  const needJadwal = entity === 'jadwal' || entity === 'kehadiran';

  const [prodiRes, dosenRes, ruangRes, mkRes, mhsRes, jadwalRes] = await Promise.all([
    needProdi ? supabase.from('prodi').select('id, kode') : Promise.resolve(null),
    needDosen ? supabase.from('dosen').select('id, nidn') : Promise.resolve(null),
    needRuang ? supabase.from('ruang').select('id, kode_ruang') : Promise.resolve(null),
    needMk ? supabase.from('mata_kuliah').select('id, kode_mk') : Promise.resolve(null),
    needMhs ? supabase.from('mahasiswa').select('id, nim') : Promise.resolve(null),
    needJadwal
      ? supabase.from('jadwal').select('id, mata_kuliah_id, hari, jam_mulai, kelas')
      : Promise.resolve(null),
  ]);

  if (prodiRes?.error) throw new Error(`Gagal memuat prodi: ${prodiRes.error.message}`);
  if (dosenRes?.error) throw new Error(`Gagal memuat dosen: ${dosenRes.error.message}`);
  if (ruangRes?.error) throw new Error(`Gagal memuat ruang: ${ruangRes.error.message}`);
  if (mkRes?.error) throw new Error(`Gagal memuat mata_kuliah: ${mkRes.error.message}`);
  if (mhsRes?.error) throw new Error(`Gagal memuat mahasiswa: ${mhsRes.error.message}`);
  if (jadwalRes?.error) throw new Error(`Gagal memuat jadwal: ${jadwalRes.error.message}`);

  for (const row of prodiRes?.data ?? []) {
    const key = String(row.kode).trim().toLowerCase();
    maps.prodiByKode.set(key, Number(row.id));
    if (entity === 'prodi') maps.existingByNaturalKey.set(key, Number(row.id));
  }

  for (const row of dosenRes?.data ?? []) {
    const key = String(row.nidn).trim().toLowerCase();
    maps.dosenByNidn.set(key, Number(row.id));
    if (entity === 'dosen') maps.existingByNaturalKey.set(key, Number(row.id));
  }

  for (const row of ruangRes?.data ?? []) {
    const key = String(row.kode_ruang).trim().toLowerCase();
    maps.ruangByKode.set(key, Number(row.id));
    if (entity === 'ruang') maps.existingByNaturalKey.set(key, Number(row.id));
  }

  for (const row of mkRes?.data ?? []) {
    const key = String(row.kode_mk).trim().toLowerCase();
    const id = Number(row.id);
    maps.mkByKode.set(key, id);
    maps.mkKodeById.set(id, key);
    if (entity === 'mata_kuliah') maps.existingByNaturalKey.set(key, id);
  }

  for (const row of mhsRes?.data ?? []) {
    const key = String(row.nim).trim().toLowerCase();
    maps.mhsByNim.set(key, Number(row.id));
    if (entity === 'mahasiswa') maps.existingByNaturalKey.set(key, Number(row.id));
  }

  for (const row of jadwalRes?.data ?? []) {
    const id = Number(row.id);
    const mkId = Number(row.mata_kuliah_id);
    const kelasKey = String(row.kelas).trim().toLowerCase();
    const mkKode = maps.mkKodeById.get(mkId);
    if (mkKode) {
      maps.jadwalByMkKelas.set(`${mkKode}|${kelasKey}`, id);
    }
    if (entity === 'jadwal') {
      const jamShort = String(row.jam_mulai).slice(0, 5);
      const hariKey = String(row.hari).trim().toLowerCase();
      maps.existingByNaturalKey.set(`${mkId}|${kelasKey}|${hariKey}|${jamShort}`, id);
    }
  }

  // Ambil existing keys khusus untuk nilai, kehadiran, ukt
  if (entity === 'nilai') {
    const res = await supabase.from('nilai').select('id, mahasiswa_id, mata_kuliah_id, semester');
    if (res.error) throw new Error(`Gagal memuat nilai: ${res.error.message}`);
    for (const row of res.data ?? []) {
      maps.existingByNaturalKey.set(
        `${row.mahasiswa_id}|${row.mata_kuliah_id}|${row.semester}`,
        Number(row.id)
      );
    }
  } else if (entity === 'kehadiran') {
    const res = await supabase
      .from('kehadiran')
      .select('id, mahasiswa_id, jadwal_id, pertemuan_ke');
    if (res.error) throw new Error(`Gagal memuat kehadiran: ${res.error.message}`);
    for (const row of res.data ?? []) {
      maps.existingByNaturalKey.set(
        `${row.mahasiswa_id}|${row.jadwal_id}|${row.pertemuan_ke}`,
        Number(row.id)
      );
    }
  } else if (entity === 'ukt') {
    const res = await supabase.from('ukt').select('id, mahasiswa_id, semester, tahun_ajaran');
    if (res.error) throw new Error(`Gagal memuat ukt: ${res.error.message}`);
    for (const row of res.data ?? []) {
      maps.existingByNaturalKey.set(
        `${row.mahasiswa_id}|${row.semester}|${String(row.tahun_ajaran).trim().toLowerCase()}`,
        Number(row.id)
      );
    }
  }

  return maps;
}

export async function validateCsvForEntity(
  entity: CsvEntityType,
  csvText: string
): Promise<CsvValidationResult> {
  const config = getEntityConfig(entity);
  const { headers, records } = parseCsvText(csvText);

  const missingColumns = config.requiredColumns.filter((col) => !headers.includes(col));
  if (missingColumns.length > 0 || records.length === 0) {
    return {
      headers,
      missingColumns,
      rows: [],
      summary: { total: 0, validNew: 0, validDuplicate: 0, invalid: 0 },
    };
  }

  const maps = await fetchLookupMaps(entity);
  const seenKeysInCsv = new Set<string>();
  const rows: ParsedCsvPreviewRow[] = [];

  for (let i = 0; i < records.length; i++) {
    const raw = records[i];
    const rowNumber = i + 2; // Baris 1 adalah header
    const errors: string[] = [];
    let payload: Record<string, unknown> | null = null;
    let naturalKey = '';
    let extraPassword: string | undefined;

    switch (entity) {
      case 'prodi': {
        const kode = raw.kode ?? '';
        const nama = raw.nama ?? '';
        if (!kode) errors.push('kode wajib diisi');
        if (!nama) errors.push('nama wajib diisi');
        naturalKey = kode.toLowerCase();
        if (errors.length === 0) payload = { kode, nama };
        break;
      }

      case 'dosen': {
        const nidn = raw.nidn ?? '';
        const nama = raw.nama ?? '';
        if (!nidn) errors.push('nidn wajib diisi');
        if (!nama) errors.push('nama wajib diisi');
        naturalKey = nidn.toLowerCase();
        if (errors.length === 0) payload = { nidn, nama };
        break;
      }

      case 'ruang': {
        const kode_ruang = raw.kode_ruang ?? '';
        const gedung = raw.gedung ?? '';
        const kapasitas = parseFiniteNumber(raw.kapasitas ?? '');
        if (!kode_ruang) errors.push('kode_ruang wajib diisi');
        if (!gedung) errors.push('gedung wajib diisi');
        if (kapasitas === null || !Number.isInteger(kapasitas) || kapasitas <= 0) {
          errors.push('kapasitas harus bilangan bulat > 0');
        }
        naturalKey = kode_ruang.toLowerCase();
        if (errors.length === 0) payload = { kode_ruang, gedung, kapasitas };
        break;
      }

      case 'mata_kuliah': {
        const kode_mk = raw.kode_mk ?? '';
        const nama_mk = raw.nama_mk ?? '';
        const sks = parseFiniteNumber(raw.sks ?? '');
        if (!kode_mk) errors.push('kode_mk wajib diisi');
        if (!nama_mk) errors.push('nama_mk wajib diisi');
        if (sks === null || !Number.isInteger(sks) || sks < 1 || sks > 8) {
          errors.push('sks harus bilangan bulat 1–8');
        }
        naturalKey = kode_mk.toLowerCase();
        if (errors.length === 0) payload = { kode_mk, nama_mk, sks };
        break;
      }

      case 'mahasiswa': {
        const nim = raw.nim ?? '';
        const nama = raw.nama ?? '';
        const kodeProdi = (raw.kode_prodi ?? '').toLowerCase();
        const angkatan = parseFiniteNumber(raw.angkatan ?? '');
        const statusRaw = (raw.status ?? '').toLowerCase() || 'aktif';
        const dosen_pa = raw.dosen_pa || null;
        extraPassword = raw.password || undefined;

        if (!nim) errors.push('nim wajib diisi');
        if (!nama) errors.push('nama wajib diisi');
        const prodi_id = maps.prodiByKode.get(kodeProdi);
        if (!prodi_id) errors.push(`kode_prodi "${raw.kode_prodi}" belum terdaftar di tabel prodi`);
        if (angkatan === null || !Number.isInteger(angkatan) || angkatan < 2000 || angkatan > 2100) {
          errors.push('angkatan harus tahun valid (misal 2025)');
        }
        if (!['aktif', 'cuti', 'lulus', 'nonaktif'].includes(statusRaw)) {
          errors.push('status harus aktif/cuti/lulus/nonaktif');
        }
        naturalKey = nim.toLowerCase();
        if (errors.length === 0) {
          payload = { nim, nama, prodi_id, angkatan, status: statusRaw, dosen_pa };
        }
        break;
      }

      case 'jadwal': {
        const kodeMk = (raw.kode_mk ?? '').toLowerCase();
        const nidnDosen = (raw.nidn_dosen ?? '').toLowerCase();
        const kodeRuang = (raw.kode_ruang ?? '').toLowerCase();
        const hari = raw.hari ?? '';
        const jamMulai = normalizeTime(raw.jam_mulai ?? '');
        const jamSelesai = normalizeTime(raw.jam_selesai ?? '');
        const kelas = raw.kelas ?? '';

        const mata_kuliah_id = maps.mkByKode.get(kodeMk);
        const dosen_id = maps.dosenByNidn.get(nidnDosen);
        const ruang_id = maps.ruangByKode.get(kodeRuang);

        if (!mata_kuliah_id) errors.push(`kode_mk "${raw.kode_mk}" tidak ditemukan`);
        if (!dosen_id) errors.push(`nidn_dosen "${raw.nidn_dosen}" tidak ditemukan`);
        if (!ruang_id) errors.push(`kode_ruang "${raw.kode_ruang}" tidak ditemukan`);
        if (!hari) errors.push('hari wajib diisi');
        if (!jamMulai) errors.push('jam_mulai harus format HH:MM');
        if (!jamSelesai) errors.push('jam_selesai harus format HH:MM');
        if (jamMulai && jamSelesai && jamSelesai <= jamMulai) {
          errors.push('jam_selesai harus lebih besar dari jam_mulai');
        }
        if (!kelas) errors.push('kelas wajib diisi');

        if (mata_kuliah_id && jamMulai && hari && kelas) {
          naturalKey = `${mata_kuliah_id}|${kelas.toLowerCase()}|${hari.toLowerCase()}|${jamMulai.slice(0, 5)}`;
        }
        if (errors.length === 0) {
          payload = {
            mata_kuliah_id,
            dosen_id,
            ruang_id,
            hari,
            jam_mulai: jamMulai,
            jam_selesai: jamSelesai,
            kelas,
          };
        }
        break;
      }

      case 'nilai': {
        const nimKey = (raw.nim ?? '').toLowerCase();
        const mkKey = (raw.kode_mk ?? '').toLowerCase();
        const semester = parseFiniteNumber(raw.semester ?? '');
        const nilaiTugas = parseFiniteNumber(raw.nilai_tugas ?? '');
        const nilaiUts = parseFiniteNumber(raw.nilai_uts ?? '');
        const nilaiUas = parseFiniteNumber(raw.nilai_uas ?? '');

        const mahasiswa_id = maps.mhsByNim.get(nimKey);
        const mata_kuliah_id = maps.mkByKode.get(mkKey);

        if (!mahasiswa_id) errors.push(`nim "${raw.nim}" tidak ditemukan`);
        if (!mata_kuliah_id) errors.push(`kode_mk "${raw.kode_mk}" tidak ditemukan`);
        if (semester === null || !Number.isInteger(semester) || semester < 1 || semester > 14) {
          errors.push('semester harus angka 1–14');
        }
        if (nilaiTugas === null || nilaiTugas < 0 || nilaiTugas > 100) {
          errors.push('nilai_tugas harus 0–100');
        }
        if (nilaiUts === null || nilaiUts < 0 || nilaiUts > 100) {
          errors.push('nilai_uts harus 0–100');
        }
        if (nilaiUas === null || nilaiUas < 0 || nilaiUas > 100) {
          errors.push('nilai_uas harus 0–100');
        }

        let nilaiAkhir: NilaiHuruf | null = null;
        let bobot: number | null = null;

        if (raw.nilai_akhir) {
          const upper = raw.nilai_akhir.toUpperCase() as NilaiHuruf;
          if (upper in GRADE_BOBOT_MAP) {
            nilaiAkhir = upper;
          } else {
            errors.push(`nilai_akhir "${raw.nilai_akhir}" tidak valid (A, A-, B+, B, B-, C+, C, D, E)`);
          }
        } else if (nilaiTugas !== null && nilaiUts !== null && nilaiUas !== null) {
          const computed = computeGradeFromScore(nilaiTugas * 0.3 + nilaiUts * 0.3 + nilaiUas * 0.4);
          nilaiAkhir = computed.huruf;
          bobot = computed.bobot;
        }

        if (raw.bobot) {
          const parsedBobot = parseFiniteNumber(raw.bobot);
          if (parsedBobot === null || parsedBobot < 0 || parsedBobot > 4) {
            errors.push('bobot harus antara 0–4');
          } else {
            bobot = parsedBobot;
          }
        } else if (bobot === null && nilaiAkhir !== null) {
          bobot = GRADE_BOBOT_MAP[nilaiAkhir];
        }

        const explicitLulus = parseOptionalBoolean(raw.status_lulus ?? '');
        if (raw.status_lulus && explicitLulus === null) {
          errors.push('status_lulus harus true/false/ya/tidak');
        }
        const statusLulus = explicitLulus ?? (bobot !== null ? bobot >= 2.0 : true);

        if (mahasiswa_id && mata_kuliah_id && semester !== null) {
          naturalKey = `${mahasiswa_id}|${mata_kuliah_id}|${semester}`;
        }

        if (errors.length === 0) {
          payload = {
            mahasiswa_id,
            mata_kuliah_id,
            semester,
            nilai_tugas: nilaiTugas,
            nilai_uts: nilaiUts,
            nilai_uas: nilaiUas,
            nilai_akhir: nilaiAkhir,
            bobot,
            status_lulus: statusLulus,
          };
        }
        break;
      }

      case 'kehadiran': {
        const nimKey = (raw.nim ?? '').toLowerCase();
        const mkKey = (raw.kode_mk ?? '').toLowerCase();
        const kelasKey = (raw.kelas ?? '').toLowerCase();
        const pertemuanKe = parseFiniteNumber(raw.pertemuan_ke ?? '');
        const tanggal = raw.tanggal ?? '';
        const statusRaw = (raw.status ?? '').toLowerCase();

        const mahasiswa_id = maps.mhsByNim.get(nimKey);
        const jadwal_id = maps.jadwalByMkKelas.get(`${mkKey}|${kelasKey}`);

        if (!mahasiswa_id) errors.push(`nim "${raw.nim}" tidak ditemukan`);
        if (!jadwal_id) {
          errors.push(`jadwal untuk MK "${raw.kode_mk}" kelas "${raw.kelas}" tidak ditemukan`);
        }
        if (pertemuanKe === null || !Number.isInteger(pertemuanKe) || pertemuanKe < 1 || pertemuanKe > 32) {
          errors.push('pertemuan_ke harus bilangan bulat 1–32');
        }
        if (!isValidIsoDate(tanggal)) errors.push('tanggal harus format YYYY-MM-DD');
        if (!['hadir', 'izin', 'sakit', 'alfa'].includes(statusRaw)) {
          errors.push('status harus hadir/izin/sakit/alfa');
        }

        if (mahasiswa_id && jadwal_id && pertemuanKe !== null) {
          naturalKey = `${mahasiswa_id}|${jadwal_id}|${pertemuanKe}`;
        }

        if (errors.length === 0) {
          payload = {
            mahasiswa_id,
            jadwal_id,
            pertemuan_ke: pertemuanKe,
            tanggal,
            status: statusRaw,
          };
        }
        break;
      }

      case 'ukt': {
        const nimKey = (raw.nim ?? '').toLowerCase();
        const semester = parseFiniteNumber(raw.semester ?? '');
        const tahunAjaran = raw.tahun_ajaran ?? '';
        const jumlah = parseFiniteNumber(raw.jumlah ?? '');
        const statusRaw = (raw.status ?? '').toLowerCase();
        const jatuhTempo = raw.jatuh_tempo ?? '';
        const tanggalBayar = raw.tanggal_bayar || null;
        const metodePembayaran = raw.metode_pembayaran || null;

        const mahasiswa_id = maps.mhsByNim.get(nimKey);

        if (!mahasiswa_id) errors.push(`nim "${raw.nim}" tidak ditemukan`);
        if (semester === null || !Number.isInteger(semester) || semester < 1 || semester > 14) {
          errors.push('semester harus bilangan bulat 1–14');
        }
        if (!tahunAjaran) errors.push('tahun_ajaran wajib diisi (misal 2026/2027)');
        if (jumlah === null || jumlah < 0) errors.push('jumlah harus angka >= 0');
        if (!['lunas', 'cicilan', 'belum_bayar'].includes(statusRaw)) {
          errors.push('status harus lunas/cicilan/belum_bayar');
        }
        if (!isValidIsoDate(jatuhTempo)) errors.push('jatuh_tempo harus format YYYY-MM-DD');
        if (tanggalBayar && !isValidIsoDate(tanggalBayar)) {
          errors.push('tanggal_bayar harus format YYYY-MM-DD');
        }

        if (mahasiswa_id && semester !== null && tahunAjaran) {
          naturalKey = `${mahasiswa_id}|${semester}|${tahunAjaran.toLowerCase()}`;
        }

        if (errors.length === 0) {
          payload = {
            mahasiswa_id,
            semester,
            tahun_ajaran: tahunAjaran,
            jumlah,
            status: statusRaw,
            jatuh_tempo: jatuhTempo,
            tanggal_bayar: tanggalBayar,
            metode_pembayaran: metodePembayaran,
          };
        }
        break;
      }
    }

    // Deteksi duplikat di dalam file CSV yang sama
    if (errors.length === 0 && naturalKey) {
      if (seenKeysInCsv.has(naturalKey)) {
        errors.push('Duplikat dengan baris sebelumnya pada file CSV yang sama');
      } else {
        seenKeysInCsv.add(naturalKey);
      }
    }

    const existingId =
      errors.length === 0 && naturalKey ? (maps.existingByNaturalKey.get(naturalKey) ?? null) : null;

    const status: ParsedCsvPreviewRow['status'] =
      errors.length > 0 ? 'error' : existingId !== null ? 'valid_duplicate' : 'valid_new';

    rows.push({
      rowNumber,
      raw,
      payload: errors.length === 0 ? payload : null,
      naturalKey,
      existingId,
      extraPassword,
      errors,
      status,
    });
  }

  return {
    headers,
    missingColumns: [],
    rows,
    summary: {
      total: rows.length,
      validNew: rows.filter((r) => r.status === 'valid_new').length,
      validDuplicate: rows.filter((r) => r.status === 'valid_duplicate').length,
      invalid: rows.filter((r) => r.status === 'error').length,
    },
  };
}

// =============================================
// 5. Eksekusi Injeksi ke Supabase
// =============================================

const BATCH_SIZE = 50;

export async function executeCsvImport(
  entity: CsvEntityType,
  validatedRows: ParsedCsvPreviewRow[],
  options: { duplicateMode: DuplicateMode; autoCreateUsers: boolean }
): Promise<CsvImportExecutionResult> {
  const result: CsvImportExecutionResult = {
    inserted: 0,
    updated: 0,
    skipped: 0,
    usersCreated: 0,
    failed: 0,
    errors: [],
  };

  const newRows = validatedRows.filter((r) => r.status === 'valid_new' && r.payload !== null);
  const dupRows = validatedRows.filter((r) => r.status === 'valid_duplicate' && r.payload !== null);

  if (options.duplicateMode === 'skip') {
    result.skipped = dupRows.length;
  }

  // Khusus entitas mahasiswa: opsional auto-create akun di tabel users lalu tautkan user_id
  const userIdByNim = new Map<string, number>();
  if (entity === 'mahasiswa' && options.autoCreateUsers) {
    const candidates = options.duplicateMode === 'update' ? [...newRows, ...dupRows] : newRows;
    if (candidates.length > 0) {
      const existingUsersRes = await supabase.from('users').select('id, username');
      if (existingUsersRes.error) {
        result.errors.push(`Gagal memeriksa tabel users: ${existingUsersRes.error.message}`);
      } else {
        for (const u of existingUsersRes.data ?? []) {
          userIdByNim.set(String(u.username).trim().toLowerCase(), Number(u.id));
        }

        const usersToInsert: { username: string; password_hash: string; role: 'mahasiswa' }[] = [];
        for (const row of candidates) {
          const nim = String(row.payload?.nim ?? '').trim();
          const nimKey = nim.toLowerCase();
          if (nim && !userIdByNim.has(nimKey)) {
            usersToInsert.push({
              username: nim,
              password_hash: row.extraPassword?.trim() || nim,
              role: 'mahasiswa',
            });
            // Tandai sementara agar tidak double insert dalam satu batch
            userIdByNim.set(nimKey, -1);
          }
        }

        for (let i = 0; i < usersToInsert.length; i += BATCH_SIZE) {
          const chunk = usersToInsert.slice(i, i + BATCH_SIZE);
          const insertedUsers = await supabase
            .from('users')
            .insert(chunk)
            .select('id, username');

          if (insertedUsers.error) {
            result.errors.push(`Gagal membuat akun users: ${insertedUsers.error.message}`);
          } else {
            for (const u of insertedUsers.data ?? []) {
              userIdByNim.set(String(u.username).trim().toLowerCase(), Number(u.id));
              result.usersCreated++;
            }
          }
        }
      }
    }
  }

  // 1. Batch insert baris baru
  const insertPayloads = newRows.map((row) => {
    const payload = { ...(row.payload as Record<string, unknown>) };
    if (entity === 'mahasiswa' && options.autoCreateUsers) {
      const uid = userIdByNim.get(String(payload.nim ?? '').trim().toLowerCase());
      if (uid && uid > 0) payload.user_id = uid;
    }
    return { rowNumber: row.rowNumber, payload };
  });

  for (let i = 0; i < insertPayloads.length; i += BATCH_SIZE) {
    const chunk = insertPayloads.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.from(entity).insert(chunk.map((c) => c.payload));

    if (!error) {
      result.inserted += chunk.length;
    } else {
      // Fallback per baris agar 1 baris bermasalah tidak menggagalkan seluruh batch
      for (const item of chunk) {
        const single = await supabase.from(entity).insert(item.payload);
        if (single.error) {
          result.failed++;
          result.errors.push(`Baris ${item.rowNumber}: ${single.error.message}`);
        } else {
          result.inserted++;
        }
      }
    }
  }

  // 2. Update baris duplikat jika mode = 'update'
  if (options.duplicateMode === 'update') {
    for (const row of dupRows) {
      if (row.existingId === null || !row.payload) continue;
      const payload = { ...row.payload };
      if (entity === 'mahasiswa' && options.autoCreateUsers) {
        const uid = userIdByNim.get(String(payload.nim ?? '').trim().toLowerCase());
        if (uid && uid > 0) payload.user_id = uid;
      }

      const { error } = await supabase.from(entity).update(payload).eq('id', row.existingId);
      if (error) {
        result.failed++;
        result.errors.push(`Baris ${row.rowNumber} (update): ${error.message}`);
      } else {
        result.updated++;
      }
    }
  }

  return result;
}