import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  CreditCard,
  HeartHandshake,
  Info,
} from 'lucide-react';
import type { Mahasiswa, Nilai, Ukt, Jadwal, Kehadiran } from '../../types/sipadu';
import { MetricCard } from '../common/MetricCard';
import { IpkTrendChart } from '../charts/IpkTrendChart';
import ChatDosenPA from './ChatDosenPA';


interface OrangTuaDashboardProps {
  mahasiswa: Mahasiswa;
  nilaiList: Nilai[];
  uktList: Ukt[];
  jadwalList: Jadwal[];
  kehadiranList: Kehadiran[];
  prodiNama?: string;
}

const num = (v: unknown) => Number(v) || 0;
const rupiah = (v: unknown) => `Rp ${num(v).toLocaleString('id-ID')}`;
const sksOf = (n: Nilai) => num(n.mata_kuliah?.sks);
const mutuOf = (n: Nilai) => num(n.bobot) * sksOf(n);

const UKT_STATUS_META: Record<
  Ukt['status'],
  { label: string; box: string; head: string; amount: string; text: string; badge: string; textColor: string }
> = {
  lunas: {
    label: 'LUNAS',
    box: 'bg-emerald-50 border-emerald-200',
    head: 'text-emerald-800',
    amount: 'text-emerald-950',
    text: 'text-emerald-800',
    badge: 'bg-emerald-600 text-white',
    textColor: 'text-emerald-600',
  },
  cicilan: {
    label: 'CICILAN',
    box: 'bg-amber-50 border-amber-200',
    head: 'text-amber-800',
    amount: 'text-amber-950',
    text: 'text-amber-800',
    badge: 'bg-amber-600 text-white',
    textColor: 'text-amber-600',
  },
  belum_bayar: {
    label: 'BELUM BAYAR',
    box: 'bg-red-50 border-red-200',
    head: 'text-red-800',
    amount: 'text-red-950',
    text: 'text-red-800',
    badge: 'bg-red-600 text-white',
    textColor: 'text-red-600',
  },
};

export const OrangTuaDashboard: React.FC<OrangTuaDashboardProps> = ({
  mahasiswa,
  nilaiList,
  uktList,
  jadwalList,
  kehadiranList,
  prodiNama,
}) => {
  const semesters = useMemo(
    () => Array.from(new Set(nilaiList.map((n) => n.semester))).sort((a, b) => b - a),
    [nilaiList]
  );
  const currentSemester = semesters[0] ?? null;
  const [selectedSemester, setSelectedSemester] = useState<number | null>(null);
  const activeSemester = selectedSemester ?? currentSemester;

  // Hitung IPK kumulatif & total SKS dari database
  const totalSksSemua = useMemo(() => nilaiList.reduce((sum, n) => sum + sksOf(n), 0), [nilaiList]);
  const totalMutuSemua = useMemo(() => nilaiList.reduce((sum, n) => sum + mutuOf(n), 0), [nilaiList]);
  const ipkNum = totalSksSemua > 0 ? totalMutuSemua / totalSksSemua : null;
  const ipkFormatted = ipkNum !== null ? ipkNum.toFixed(2) : '—';

  const predikatLabel =
    ipkNum === null
      ? 'Belum ada data nilai'
      : ipkNum >= 3.51
        ? 'Kategori: Sangat Memuaskan (Cum Laude)'
        : ipkNum >= 3.0
          ? 'Kategori: Sangat Memuaskan'
          : 'Kategori: Memuaskan';

  // Filter nilai per semester terpilih
  const semesterGrades = useMemo(
    () => (activeSemester === null ? [] : nilaiList.filter((n) => n.semester === activeSemester)),
    [nilaiList, activeSemester]
  );
  const totalSks = semesterGrades.reduce((sum, n) => sum + sksOf(n), 0);
  const totalMutu = semesterGrades.reduce((sum, n) => sum + mutuOf(n), 0);
  const ips = totalSks > 0 ? (totalMutu / totalSks).toFixed(2) : '—';

  // Tren IPK & IPS untuk IpkTrendChart
  const semesterGpaData = useMemo(() => {
    const ascSemesters = [...semesters].sort((a, b) => a - b);
    let cumSks = 0;
    let cumMutu = 0;

    return ascSemesters.map((sem) => {
      const rows = nilaiList.filter((n) => n.semester === sem);
      const semSks = rows.reduce((a, n) => a + sksOf(n), 0);
      const semMutu = rows.reduce((a, n) => a + mutuOf(n), 0);
      const semIps = semSks > 0 ? Number((semMutu / semSks).toFixed(2)) : 0;

      cumSks += semSks;
      cumMutu += semMutu;
      const semIpk = cumSks > 0 ? Number((cumMutu / cumSks).toFixed(2)) : 0;

      return {
        semester: `Sem ${sem}`,
        ips: semIps,
        ipk: semIpk,
        sks: semSks,
      };
    });
  }, [nilaiList, semesters]);

  // Rekap kehadiran dari tabel kehadiran
  const kehadiranSummary = useMemo(() => {
    const totalPertemuan = kehadiranList.length;
    const hadir = kehadiranList.filter((k) => k.status === 'hadir').length;
    const sakit = kehadiranList.filter((k) => k.status === 'sakit').length;
    const izin = kehadiranList.filter((k) => k.status === 'izin').length;
    const alfa = kehadiranList.filter((k) => k.status === 'alfa').length;
    const persentase = totalPertemuan > 0 ? Number(((hadir / totalPertemuan) * 100).toFixed(1)) : 0;

    const perMkMap = new Map<number, { nama_mk: string; hadir: number; total: number }>();
    for (const k of kehadiranList) {
      const jadwal = jadwalList.find((j) => j.id === k.jadwal_id);
      const namaMk = k.mata_kuliah_nama || jadwal?.mata_kuliah?.nama_mk || `Jadwal #${k.jadwal_id}`;
      const cur = perMkMap.get(k.jadwal_id) ?? { nama_mk: namaMk, hadir: 0, total: 0 };
      cur.total += 1;
      if (k.status === 'hadir') cur.hadir += 1;
      perMkMap.set(k.jadwal_id, cur);
    }

    const perMataKuliah = Array.from(perMkMap.values()).map((mk) => ({
      ...mk,
      persentase: mk.total > 0 ? Number(((mk.hadir / mk.total) * 100).toFixed(1)) : 0,
    }));

    return { totalPertemuan, hadir, sakit, izin, alfa, persentase, perMataKuliah };
  }, [kehadiranList, jadwalList]);

  // Pemetaan nama dosen pengampu per mata_kuliah_id dari tabel jadwal + dosen
  const dosenByMkId = useMemo(() => {
    const map = new Map<number, string>();
    for (const j of jadwalList) {
      if (j.dosen?.nama && !map.has(j.mata_kuliah_id)) {
        map.set(j.mata_kuliah_id, j.dosen.nama);
      }
    }
    return map;
  }, [jadwalList]);

  // UKT terbaru & riwayat sebelumnya
  const sortedUkt = useMemo(() => [...uktList].sort((a, b) => b.semester - a.semester), [uktList]);
  const latestUkt = sortedUkt[0];
  const previousUkt = sortedUkt.slice(1).sort((a, b) => a.semester - b.semester);
  const latestUktMeta = latestUkt ? UKT_STATUS_META[latestUkt.status] : null;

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
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white mt-1">
                Pemantauan Studi: {mahasiswa.nama}
              </h2>
              <p className="text-xs text-emerald-100/80 mt-1">
                NIM: <strong className="text-white font-mono">{mahasiswa.nim}</strong> •{' '}
                {prodiNama ?? 'Teknik Informatika'} • Semester {currentSemester ?? '—'}
              </p>
            </div>
          </div>

          {/* Tombol chat dosen PA */}
          <div className="w-full md:w-auto shrink-0">
            <ChatDosenPA
              nim={mahasiswa.nim}
              nama={mahasiswa.nama}
              dosenPa={mahasiswa.dosen_pa ?? null}
            />
          </div>
        </div>

        {/* Notice Bar for Parents */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-100/90">
          <Info className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            Halaman ini khusus disediakan bagi orang tua untuk memantau kemajuan nilai, kehadiran kelas, dan pelunasan UKT mahasiswa secara transparan.
          </span>
        </div>
      </div>

      {/* 4 Summary Cards specifically worded for parents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Indeks Prestasi (IPK)"
          value={ipkFormatted}
          subtitle={predikatLabel}
          colorTheme="indigo"
          badge={{
            text: ipkNum !== null && ipkNum >= 3.5 ? 'Sangat Baik' : ipkNum !== null ? 'Baik' : 'Belum ada data',
            variant: ipkNum !== null ? 'success' : 'info',
          }}
          icon={<GraduationCap className="w-6 h-6" />}
        />

        <MetricCard
          title="Total SKS Diselesaikan"
          value={`${totalSksSemua} SKS`}
          subtitle={`${nilaiList.length} mata kuliah tercatat`}
          colorTheme="blue"
          badge={{ text: `Sem ${currentSemester ?? '—'}`, variant: 'info' }}
          icon={<BookOpen className="w-6 h-6" />}
        />

        <MetricCard
          title="Kehadiran di Kelas"
          value={kehadiranSummary.totalPertemuan > 0 ? `${kehadiranSummary.persentase}%` : '—'}
          subtitle={
            kehadiranSummary.totalPertemuan > 0
              ? `${kehadiranSummary.hadir} dari ${kehadiranSummary.totalPertemuan} sesi (${kehadiranSummary.alfa} Alfa)`
              : 'Belum ada presensi tercatat'
          }
          colorTheme="emerald"
          badge={
            kehadiranSummary.totalPertemuan === 0
              ? { text: 'Belum ada data', variant: 'info' }
              : kehadiranSummary.persentase >= 75
                ? { text: 'Disiplin', variant: 'success' }
                : { text: 'Perlu Perhatian', variant: 'warning' }
          }
          icon={<CheckCircle2 className="w-6 h-6" />}
        />

        <MetricCard
          title="Status UKT Mahasiswa"
          value={latestUktMeta?.label ?? 'BELUM ADA DATA'}
          subtitle={
            latestUkt
              ? `Semester ${latestUkt.semester} • ${rupiah(latestUkt.jumlah)}`
              : 'Belum ada tagihan tercatat'
          }
          colorTheme="amber"
          badge={
            latestUkt?.status === 'lunas'
              ? { text: 'Aman', variant: 'success' }
              : { text: latestUkt ? 'Perlu Pelunasan' : 'Kosong', variant: 'info' }
          }
          icon={<CreditCard className="w-6 h-6" />}
        />
      </div>

      {/* Main Grid for Parents: Charts & Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GPA Progress */}
        <div className="space-y-4">
          <IpkTrendChart data={semesterGpaData} />
        </div>

        {/* Attendance Monitoring */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-semibold text-slate-800">Catatan Kehadiran Perkuliahan</h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Tingkat Kehadiran: {kehadiranSummary.totalPertemuan > 0 ? `${kehadiranSummary.persentase}%` : '—'}
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Rekapitulasi absensi mahasiswa selama perkuliahan semester berjalan:
            </p>

            <div className="grid grid-cols-4 gap-3 text-center mb-5">
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                <span className="text-xs text-slate-500 font-medium block">Hadir</span>
                <span className="text-xl font-bold text-emerald-600">{kehadiranSummary.hadir}</span>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
                <span className="text-xs text-slate-500 font-medium block">Izin</span>
                <span className="text-xl font-bold text-blue-600">{kehadiranSummary.izin}</span>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                <span className="text-xs text-slate-500 font-medium block">Sakit</span>
                <span className="text-xl font-bold text-amber-600">{kehadiranSummary.sakit}</span>
              </div>
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl">
                <span className="text-xs text-slate-500 font-medium block">Alfa</span>
                <span className="text-xl font-bold text-rose-600">{kehadiranSummary.alfa}</span>
              </div>
            </div>

            {/* Attendance bars */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Kehadiran Tiap Mata Kuliah:
              </h4>
              {kehadiranSummary.perMataKuliah.length === 0 && (
                <p className="text-xs text-slate-500 py-3 text-center">
                  Belum ada data presensi tercatat.
                </p>
              )}
              {kehadiranSummary.perMataKuliah.map((mk, idx) => (
                <div key={idx} className="text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium text-slate-800">{mk.nama_mk}</span>
                    <span className="font-semibold text-emerald-700">{mk.persentase}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${mk.persentase}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 p-3 bg-emerald-50/60 border border-emerald-200/60 rounded-lg text-xs text-emerald-800">
            {kehadiranSummary.totalPertemuan === 0 ? (
              <>ℹ <strong>Keterangan untuk Orang Tua:</strong> Data presensi belum diinput oleh dosen pengampu untuk semester ini.</>
            ) : kehadiranSummary.persentase >= 75 ? (
              <>✓ <strong>Keterangan untuk Orang Tua:</strong> Mahasiswa memiliki catatan disiplin yang baik dan memenuhi syarat batas absensi kampus (minimal 75%).</>
            ) : (
              <>⚠ <strong>Perhatian untuk Orang Tua:</strong> Tingkat kehadiran berada di bawah batas minimal 75% untuk syarat mengikuti UAS.</>
            )}
          </div>
        </div>
      </div>

      {/* Rincian Nilai Semester & Status Tagihan UKT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transkrip Nilai Ringkas */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <h3 className="font-semibold text-slate-800">Rincian Nilai Mata Kuliah</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Nilai akademik resmi yang diperoleh mahasiswa per semester</p>
            </div>

            {semesters.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Pilih Semester:</span>
                <select
                  value={activeSemester ?? ''}
                  onChange={(e) => setSelectedSemester(Number(e.target.value))}
                  className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 cursor-pointer"
                >
                  {semesters.map((sem) => {
                    const ta = nilaiList.find((n) => n.semester === sem)?.tahun_ajaran;
                    return (
                      <option key={sem} value={sem}>
                        Semester {sem} {ta ? `(${ta})` : ''}
                      </option>
                    );
                  })}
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
                  <th className="py-2.5 px-3">Dosen Pengampu</th>
                  <th className="py-2.5 px-3 text-center">Beban SKS</th>
                  <th className="py-2.5 px-3 text-center">Nilai Angka</th>
                  <th className="py-2.5 px-3 text-center">Predikat</th>
                  <th className="py-2.5 px-3 text-center">Mutu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {semesterGrades.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 px-4 text-center text-slate-500">
                      Belum ada nilai tercatat untuk semester ini.
                    </td>
                  </tr>
                )}
                {semesterGrades.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-medium text-slate-500">{n.mata_kuliah?.kode_mk}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{n.mata_kuliah?.nama_mk}</td>
                    <td className="py-2.5 px-3 text-slate-600">{dosenByMkId.get(n.mata_kuliah_id) ?? '—'}</td>
                    <td className="py-2.5 px-3 text-center">{n.mata_kuliah?.sks} SKS</td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold">{n.nilai_angka}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                        {n.nilai_huruf}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                      {(num(n.bobot) * sksOf(n)).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold text-slate-800 border-t border-slate-200">
                <tr>
                  <td colSpan={3} className="py-2.5 px-3 text-right">Rangkuman Semester:</td>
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


            {latestUkt && latestUktMeta ? (
              <div className={`p-4 border rounded-xl mb-4 ${latestUktMeta.box}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${latestUktMeta.head}`}>
                    Semester {latestUkt.semester} ({latestUkt.tahun_ajaran})
                  </span>
                  <span className={`font-bold text-xs px-2.5 py-0.5 rounded-full ${latestUktMeta.badge}`}>
                    {latestUktMeta.label}
                  </span>
                </div>
                <p className={`text-2xl font-bold mt-2 ${latestUktMeta.amount}`}>
                  {rupiah(latestUkt.jumlah)}
                </p>
                <div className={`mt-2 text-xs space-y-1 ${latestUktMeta.text}`}>
                  {latestUkt.tanggal_bayar ? (
                    <p>✓ Tanggal Bayar: <strong>{latestUkt.tanggal_bayar}</strong></p>
                  ) : (
                    <p>Jatuh Tempo: <strong>{latestUkt.jatuh_tempo}</strong></p>
                  )}
                  {latestUkt.metode_pembayaran && (
                    <p>✓ Metode: <strong>{latestUkt.metode_pembayaran}</strong></p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-4 text-xs text-slate-500 text-center">
                Belum ada tagihan UKT tercatat untuk mahasiswa ini.
              </div>
            )}

            {previousUkt.length > 0 && (
              <div className="text-xs text-slate-600 space-y-2 border-t border-slate-100 pt-3">
                {previousUkt.map((ukt) => (
                  <div key={ukt.id} className="flex justify-between">
                    <span>Riwayat Sem {ukt.semester}:</span>
                    <span className={`font-semibold ${UKT_STATUS_META[ukt.status].textColor}`}>
                      {UKT_STATUS_META[ukt.status].label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            {latestUkt?.status === 'lunas'
              ? '* Tidak ada tunggakan keuangan pada semester berjalan.'
              : '* Informasi tagihan disinkronkan langsung dari database akademik.'}
          </div>
        </div>
      </div>
    </div>
  );
};
