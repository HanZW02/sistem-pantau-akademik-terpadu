import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  CreditCard,
  Database,
  KeyRound,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  Mahasiswa,
  Nilai,
  ParentAccessToken,
  TokenAccessLog,
  Ukt,
  User,
} from '../../types/sipadu';
import { formatTimestamp } from '../../services/sipaduService';
import { MetricCard } from '../common/MetricCard';
import { TokenTab } from './TokenTab';
import { LogsTab } from './LogsTab';

type AdminTabId = 'tokens' | 'logs' | 'akademik' | 'users';

interface AdminDashboardProps {
  mahasiswaList: Mahasiswa[];
  tokens: ParentAccessToken[];
  tokenLogs: TokenAccessLog[];
  nilaiList: Nilai[];
  uktList: Ukt[];
  userList: User[];
  onGenerateToken: (mahasiswaId: number) => Promise<string>;
  onRevokeToken: (tokenId: number) => Promise<void>;
  onUpdateUktStatus: (uktId: number, newStatus: Ukt['status']) => Promise<void>;
  onSwitchToParentView: (mahasiswa: Mahasiswa) => void;
}

const ADMIN_TABS: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'tokens', label: 'Manajemen Token Orang Tua (FR-01)', icon: KeyRound },
  { id: 'logs', label: 'Log Percobaan Akses (FR-02 / UC-10)', icon: Activity },
  { id: 'akademik', label: 'Kelola Data Akademik & UKT (FR-10)', icon: Database },
  { id: 'users', label: 'Kelola Akun Pengguna (FR-11)', icon: Users },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  mahasiswaList,
  tokens,
  tokenLogs,
  nilaiList,
  uktList,
  userList,
  onGenerateToken,
  onRevokeToken,
  onUpdateUktStatus,
  onSwitchToParentView,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('tokens');
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [preselectedMhsId, setPreselectedMhsId] = useState<number | null>(null);

  const activeTokensCount = tokens.filter((t) => t.is_active).length;
  const activeMhsCount = mahasiswaList.filter((m) => m.status === 'aktif').length;
  const lunasUktCount = uktList.filter((u) => u.status === 'lunas').length;
  const uktLunasPercent = uktList.length > 0 ? Math.round((lunasUktCount / uktList.length) * 100) : 0;

  const handleOpenGenerateModal = (mahasiswaId: number | null = null) => {
    setActiveTab('tokens');
    setPreselectedMhsId(mahasiswaId);
    setShowGenerateModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Admin Faculty Header */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shadow-inner">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <span className="bg-purple-500/30 text-purple-200 border border-purple-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Admin Fakultas
              </span>
              <h2 className="text-xl font-bold tracking-tight text-white mt-1">
                Panel Manajemen & Pengawasan SIPADU
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Kelola hak akses token orang tua (FR-01), pemantauan log keamanan (FR-02), data akademik (FR-10), dan akun pengguna (FR-11).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={mahasiswaList.length === 0}
            onClick={() => handleOpenGenerateModal(null)}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Generate Token Orang Tua
          </button>
        </div>
      </div>

      {/* Admin Stats Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Token Akses Aktif (FR-01)"
          value={`${activeTokensCount} Token`}
          subtitle={`Dari total ${tokens.length} token diterbitkan`}
          colorTheme="purple"
          badge={{ text: 'Terkendali', variant: 'info' }}
          icon={<KeyRound className="w-6 h-6" />}
        />

        <MetricCard
          title="Total Mahasiswa"
          value={`${mahasiswaList.length} Mahasiswa`}
          subtitle={`${activeMhsCount} berstatus aktif`}
          colorTheme="blue"
          badge={{
            text: mahasiswaList.length > 0 ? `${Math.round((activeMhsCount / mahasiswaList.length) * 100)}% Aktif` : 'Kosong',
            variant: 'success',
          }}
          icon={<Users className="w-6 h-6" />}
        />

        <MetricCard
          title="Log Keamanan Akses (FR-02)"
          value={`${tokenLogs.length} Percobaan`}
          subtitle="Audit log tercatat di pangkalan data"
          colorTheme="amber"
          badge={{ text: 'Dipantau', variant: 'warning' }}
          icon={<Activity className="w-6 h-6" />}
        />

        <MetricCard
          title="Kelunasan UKT Mahasiswa"
          value={`${uktLunasPercent}%`}
          subtitle={`${lunasUktCount} dari ${uktList.length} tagihan lunas`}
          colorTheme="emerald"
          badge={{ text: uktList.length === 0 ? 'Belum Ada Data' : 'Tercatat', variant: 'success' }}
          icon={<CreditCard className="w-6 h-6" />}
        />
      </div>

      {/* Admin Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 rounded-t-xl px-4 pt-2">
        <div className="flex gap-2 sm:gap-6 overflow-x-auto">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-3 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-purple-600 text-purple-700 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Token Management (FR-01) */}
      {activeTab === 'tokens' && (
        <TokenTab
          mahasiswaList={mahasiswaList}
          tokens={tokens}
          showGenerateModal={showGenerateModal}
          preselectedMahasiswaId={preselectedMhsId}
          onOpenGenerateModal={handleOpenGenerateModal}
          onCloseGenerateModal={() => setShowGenerateModal(false)}
          onGenerateToken={onGenerateToken}
          onRevokeToken={onRevokeToken}
          onSwitchToParentView={onSwitchToParentView}
        />
      )}

      {/* Tab 2: Token Access Logs (FR-02) */}
      {activeTab === 'logs' && <LogsTab tokenLogs={tokenLogs} />}

      {/* Tab 3: Academic & UKT Management (FR-10 — akan di-upgrade jadi CRUD penuh di Fase 2) */}
      {activeTab === 'akademik' && (
        <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-8">
          <div>
            <div className="mb-3">
              <h3 className="text-base font-bold text-slate-900">
                Kelola Status Pembayaran UKT (FR-10, ENT-10)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perubahan status tagihan langsung tercermin di dashboard mahasiswa dan orang tua.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Mahasiswa</th>
                    <th className="py-3 px-4">Semester</th>
                    <th className="py-3 px-4">Nominal</th>
                    <th className="py-3 px-4">Jatuh Tempo</th>
                    <th className="py-3 px-4 text-center">Status Pembayaran</th>
                    <th className="py-3 px-4 text-center">Ubah Status Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {uktList.map((item) => {
                    const mhs = mahasiswaList.find((m) => m.id === item.mahasiswa_id);
                    const statusBadge =
                      item.status === 'lunas'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'cicilan'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">
                            {mhs?.nama ?? `Mahasiswa #${item.mahasiswa_id}`}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            NIM: {mhs?.nim ?? '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium">
                          Semester {item.semester} ({item.tahun_ajaran})
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold">
                          Rp {item.jumlah.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{item.jatuh_tempo}</td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] uppercase ${statusBadge}`}
                          >
                            {item.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <select
                            value={item.status}
                            onChange={(e) => onUpdateUktStatus(item.id, e.target.value as Ukt['status'])}
                            className="text-xs bg-slate-50 border border-slate-200 rounded-md px-2 py-1 font-semibold text-slate-700 cursor-pointer"
                          >
                            <option value="lunas">Lunas</option>
                            <option value="cicilan">Cicilan</option>
                            <option value="belum_bayar">Belum Bayar</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-purple-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Ringkasan Data Nilai Akademik (ENT-08)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekapan nilai mahasiswa yang tersimpan di pangkalan data
                </p>
              </div>
              <span className="text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 px-3 py-1 rounded-full">
                Total {nilaiList.length} Nilai Tercatat
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Mahasiswa</th>
                    <th className="py-2.5 px-3">Mata Kuliah</th>
                    <th className="py-2.5 px-3 text-center">Semester</th>
                    <th className="py-2.5 px-3 text-center">Tugas / UTS / UAS</th>
                    <th className="py-2.5 px-3 text-center">Nilai Akhir</th>
                    <th className="py-2.5 px-3 text-center">Bobot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {nilaiList.map((item) => {
                    const mhs = mahasiswaList.find((m) => m.id === item.mahasiswa_id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {mhs?.nama ?? `Mhs #${item.mahasiswa_id}`}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">{mhs?.nim ?? '—'}</div>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {item.mata_kuliah?.nama_mk ?? `MK #${item.mata_kuliah_id}`}
                        </td>
                        <td className="py-2.5 px-3 text-center">Sem {item.semester}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                          {item.nilai_tugas} / {item.nilai_uts} / {item.nilai_uas}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                            {item.nilai_akhir}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {item.bobot.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: User Management (FR-11 — akan di-upgrade jadi CRUD penuh di Fase 2) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Manajemen Akun Pengguna (FR-11, ENT-01)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar akun login mahasiswa dan staf administrator fakultas
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Username / Kredensial</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4 text-center">Role Akses</th>
                  <th className="py-3 px-4">Tanggal Pendaftaran</th>
                  <th className="py-3 px-4 text-center">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {userList.map((usr) => {
                  const mhs = mahasiswaList.find(
                    (m) => m.user_id === usr.id || m.nim === usr.username
                  );
                  return (
                    <tr key={usr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-slate-400">{usr.id}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{usr.username}</td>
                      <td className="py-3 px-4 font-medium">
                        {usr.role === 'admin' ? 'Staf Akademik FST' : mhs?.nama ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            usr.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {usr.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {formatTimestamp(usr.created_at)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {mhs ? (
                          <button
                            type="button"
                            onClick={() => handleOpenGenerateModal(mhs.id)}
                            className="px-2.5 py-1 text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            Generate Token
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};