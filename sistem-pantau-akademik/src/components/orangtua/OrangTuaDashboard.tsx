import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  CreditCard,
  HeartHandshake,
  Lock,
  Info,
} from 'lucide-react';
import type { Jadwal, Kehadiran, Mahasiswa, Nilai, Ukt } from '../../types/sipadu';
import { MetricCard } from '../common/MetricCard';
import { IpkTrendChart } from '../charts/IpkTrendChart';
import {
  TARGET_SKS,
  UKT_STYLE,
  buildAttendance,
  buildSemesterGpa,
  fmt,
  ipsOf,
  mutuOf,
  rupiah,
  sksOf,
} from '../../lib/akademik';
import { DosenChatCard } from './DosenChatCard';
import type { DosenKontak } from '../../lib/whatsapp';

interface OrangTuaDashboardProps {
  mahasiswa: Mahasiswa;
  nilaiList: Nilai[];
  uktList: Ukt[];
  kehadiranList: Kehadiran[];
  jadwalList: Jadwal[];
  prodiNama?: string;
  dosenPa?: DosenKontak;
}

export const OrangTuaDashboard: React.FC<OrangTuaDashboardProps> = ({
  mahasiswa,
  nilaiList,
  uktList,
  kehadiranList,
  jadwalList,
  prodiNama,
  dosenPa,
}) => {
  const [pickedSemester, setPickedSemester] = useState<number | null>(null);

  // ---------- semua angka dihitung dari data ----------
  const semesters = useMemo(
    () => Array.from(new Set(nilaiList.map((n) => n.semester))).sort((a, b) => b - a),
    [nilaiList]
  );
  const currentSemester = semesters[0] ?? null;
  const selectedSemester =
    pickedSemester !== null && semesters.includes(pickedSemester) ? pickedSemester : currentSemester;

  const semesterGrades = selectedSemester === null ? [] : nilaiList.filter((n) => n.semester === selectedSemester);
  const totalSks = semesterGrades.reduce((sum, n) => sum + sksOf(n), 0);
  const ips = fmt(ipsOf(semesterGrades));

  const ipk = ipsOf(nilaiList);
  const ipsTerakhir =
    currentSemester === null ? null : ipsOf(nilaiList.filter((n) => n.semester === currentSemester));
  const totalSksSemua = nilaiList.reduce((a, n) => a + sksOf(n), 0);
  const persenSks = Math.min(100, Math.round((totalSksSemua / TARGET_SKS) * 100));
  const tahunAjaranOf = (sem: number) => nilaiList.find((n) => n.semester === sem)?.tahun_ajaran;

  const semesterGpa = useMemo(() => buildSemesterGpa(nilaiList), [nilaiList]);
  const attendance = useMemo(() => buildAttendance(kehadiranList, jadwalList), [kehadiranList, jadwalList]);
  const hasAttendance = attendance.totalPertemuan > 0;
  const attendanceSafe = attendance.persentase >= 75;

  const attendanceBadge = !hasAttendance
    ? { text: 'Belum ada data', variant: 'info' as const }
    : attendanceSafe
      ? { text: 'Memenuhi syarat', variant: 'success' as const }
      : { text: 'Perlu perhatian', variant: 'danger' as const };

  const uktSorted = [...uktList].sort((a, b) => a.semester - b.semester);
  const latestUkt: Ukt | undefined = uktSorted[uktSorted.length - 1];
  const uktRiwayat = uktSorted.slice(0, -1);
  const uktStyle = latestUkt ? UKT_STYLE[latestUkt.status] : null;
  const adaTunggakan = uktList.some((u) => u.status !== 'lunas');

  return (
    <div className="space-y-6">
      {/* Official Parent Token Access Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-inner">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Portal Pantau Orang Tua / Wali
                </span>
                <span className="bg-slate-700/60 text-slate-300 text-xs px-2.5 py-0.5 rounded-full font-medium">
                  Akses Token (Read-Only)
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white mt-1">
                Pemantauan Studi: {mahasiswa.nama}
              </h2>
              <p className="text-xs text-emerald-100/80 mt-1">
                NIM: <strong className="text-white font-mono">{mahasiswa.nim}</strong> • {prodiNama ?? '—'} • Semester{' '}
                {currentSemester ?? '—'}
              </p>
            </div>
          </div>

          <div className="bg-emerald-950/60 border border-emerald-500/30 rounded-xl px-4 py-2.5 text-right w-full md:w-auto">
            <div className="flex items-center justify-start md:justify-end gap-1.5 text-emerald-300 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Token Akses Resmi Aktif</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">Mode Baca Saja (Tanpa Akun & Password)</p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-100/90">
          <Info className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            Halaman ini khusus disediakan bagi orang tua untuk memantau kemajuan nilai, kehadiran kelas, dan pelunasan UKT mahasiswa secara transparan.
          </span>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Indeks Prestasi (IPK)"
          value={fmt(ipk)}
          subtitle={`IPS semester terakhir: ${fmt(ipsTerakhir)}`}
          colorTheme="indigo"
          badge={{ text: `${nilaiList.length} mata kuliah`, variant: 'info' }}
          icon={<GraduationCap className="w-6 h-6" />}
        />

        <MetricCard
          title="Total SKS Diselesaikan"
          value={`${totalSksSemua} SKS`}
          subtitle={`${persenSks}% dari target ${TARGET_SKS} SKS`}
          colorTheme="blue"
          badge={{ text: `Sem ${currentSemester ?? '—'}`, variant: 'info' }}
          icon={<BookOpen className="w-6 h-6" />}
        />

        <MetricCard
          title="Kehadiran di Kelas"
          value={hasAttendance ? `${attendance.persentase}%` : '—'}
          subtitle={
            hasAttendance
              ? `${attendance.hadir} dari ${attendance.totalPertemuan} sesi (${attendance.alfa} Alfa)`
              : 'Belum ada data presensi'
          }
          colorTheme="emerald"
          badge={attendanceBadge}
          icon={<CheckCircle2 className="w-6 h-6" />}
        />

        <MetricCard
          title="Status UKT Mahasiswa"
          value={uktStyle?.label ?? 'BELUM ADA DATA'}
          subtitle={latestUkt ? `Semester ${latestUkt.semester}` : 'Belum ada tagihan tercatat'}
          colorTheme="amber"
          badge={
            !latestUkt
              ? undefined
              : latestUkt.status === 'lunas'
                ? { text: 'Aman', variant: 'success' }
                : latestUkt.status === 'cicilan'
                  ? { text: 'Cicilan', variant: 'warning' }
                  : { text: 'Belum bayar', variant: 'danger' }
          }
          icon={<CreditCard className="w-6 h-6" />}
        />
      </div>

      {/* Charts & Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          {semesterGpa.length > 0 ? (
            <IpkTrendChart data={semesterGpa} targetSks={TARGET_SKS} />
          ) : (
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="font-semibold text-slate-800">Grafik Perkembangan IPK & IPS</h3>
              <p className="text-sm text-slate-500 mt-2">Belum ada nilai untuk digambarkan.</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-semibold text-slate-800">Catatan Kehadiran Perkuliahan</h3>
              </div>
              {hasAttendance && (
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${attendanceSafe ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                >
                  Tingkat Kehadiran: {attendance.persentase}%
                </span>
              )}
            </div>

            {!hasAttendance && <p className="text-sm text-slate-500">Belum ada data presensi tercatat.</p>}

            {hasAttendance && (
              <>
                <p className="text-xs text-slate-500 mb-4">
                  Rekapitulasi absensi mahasiswa selama perkuliahan semester berjalan:
                </p>

                <div className="grid grid-cols-4 gap-3 text-center mb-5">
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                    <span className="text-xs text-slate-500 font-medium block">Hadir</span>
                    <span className="text-xl font-bold text-emerald-600">{attendance.hadir}</span>
                  </div>
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
                    <span className="text-xs text-slate-500 font-medium block">Izin</span>
                    <span className="text-xl font-bold text-blue-600">{attendance.izin}</span>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                    <span className="text-xs text-slate-500 font-medium block">Sakit</span>
                    <span className="text-xl font-bold text-amber-600">{attendance.sakit}</span>
                  </div>
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl">
                    <span className="text-xs text-slate-500 font-medium block">Alfa</span>
                    <span className="text-xl font-bold text-rose-600">{attendance.alfa}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Kehadiran Tiap Mata Kuliah:
                  </h4>
                  {attendance.perMataKuliah.map((mk, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-slate-800">{mk.nama_mk}</span>
                        <span className={`font-semibold ${mk.persentase >= 75 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {mk.persentase}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${mk.persentase >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${mk.persentase}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {hasAttendance && (
            <div
              className={`mt-4 p-3 border rounded-lg text-xs ${attendanceSafe
                ? 'bg-emerald-50/60 border-emerald-200/60 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
            >
              <strong>Keterangan untuk Orang Tua:</strong>{' '}
              {attendanceSafe
                ? 'Kehadiran mahasiswa memenuhi batas minimal kampus (75%).'
                : 'Kehadiran mahasiswa di bawah batas minimal kampus (75%). Disarankan menghubungi dosen pembimbing akademik.'}
            </div>
          )}
        </div>
      </div>
      <DosenChatCard mahasiswa={mahasiswa} dosenPa={dosenPa} />
      {/* Rincian Nilai Semester & Status Tagihan UKT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <h3 className="font-semibold text-slate-800">Rincian Nilai Mata Kuliah (FR-03, FR-04)</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Nilai akademik resmi yang diperoleh mahasiswa per semester</p>
            </div>

            {semesters.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Pilih Semester:</span>
                <select
                  value={selectedSemester ?? ''}
                  onChange={(e) => setPickedSemester(Number(e.target.value))}
                  className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 cursor-pointer"
                >
                  {semesters.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                      {tahunAjaranOf(s) ? ` (${tahunAjaranOf(s)})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Kode</th>
                  <th className="py-2.5 px-3">Nama Mata Kuliah</th>
                  <th className="py-2.5 px-3 text-center">Beban SKS</th>
                  <th className="py-2.5 px-3 text-center">Nilai Angka</th>
                  <th className="py-2.5 px-3 text-center">Predikat</th>
                  <th className="py-2.5 px-3 text-center">Mutu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {semesterGrades.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 px-3 text-center text-slate-500">
                      Belum ada nilai tercatat.
                    </td>
                  </tr>
                )}
                {semesterGrades.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-medium text-slate-500">{n.mata_kuliah?.kode_mk}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{n.mata_kuliah?.nama_mk}</td>
                    <td className="py-2.5 px-3 text-center">{n.mata_kuliah?.sks} SKS</td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold">{n.nilai_angka}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                        {n.nilai_huruf}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                      {mutuOf(n).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold text-slate-800 border-t border-slate-200">
                <tr>
                  <td colSpan={2} className="py-2.5 px-3 text-right">Rangkuman Semester:</td>
                  <td className="py-2.5 px-3 text-center text-blue-600 font-bold">{totalSks} SKS</td>
                  <td colSpan={2} className="py-2.5 px-3 text-right">IPS Semester:</td>
                  <td className="py-2.5 px-3 text-center font-bold text-indigo-700 text-sm font-mono">{ips}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Status UKT untuk Orang Tua */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-5 h-5 text-amber-600" />
              <h3 className="font-semibold text-slate-800">Status Pembayaran UKT</h3>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Konfirmasi status tagihan uang kuliah semester aktif dari bagian keuangan fakultas:
            </p>

            {latestUkt && uktStyle ? (
              <div className={`p-4 ${uktStyle.box} border rounded-xl mb-4`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${uktStyle.head}`}>
                    Semester {latestUkt.semester} ({latestUkt.tahun_ajaran})
                  </span>
                  <span className={`${uktStyle.badge} font-bold text-xs px-2.5 py-0.5 rounded-full`}>
                    {uktStyle.label}
                  </span>
                </div>
                <p className={`text-2xl font-bold ${uktStyle.amount} mt-2`}>{rupiah(latestUkt.jumlah)}</p>
                <div className={`mt-2 text-xs ${uktStyle.sub} space-y-1`}>
                  {latestUkt.status === 'lunas' ? (
                    <>
                      <p>Tanggal Bayar: <strong>{latestUkt.tanggal_bayar ?? '-'}</strong></p>
                      <p>Metode: <strong>{latestUkt.metode_pembayaran ?? '-'}</strong></p>
                    </>
                  ) : (
                    <p>Jatuh tempo: <strong>{latestUkt.jatuh_tempo}</strong></p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 mb-4">Belum ada tagihan UKT tercatat.</p>
            )}

            {uktRiwayat.length > 0 && (
              <div className="text-xs text-slate-600 space-y-2 border-t border-slate-100 pt-3">
                {uktRiwayat.map((u) => (
                  <div key={u.id} className="flex justify-between">
                    <span>Riwayat Sem {u.semester}:</span>
                    <span className={`font-semibold ${UKT_STYLE[u.status].head}`}>{UKT_STYLE[u.status].label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {uktList.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
              {adaTunggakan
                ? '* Ada tagihan yang belum lunas. Hubungi bagian keuangan fakultas.'
                : '* Tidak ada tunggakan keuangan.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};