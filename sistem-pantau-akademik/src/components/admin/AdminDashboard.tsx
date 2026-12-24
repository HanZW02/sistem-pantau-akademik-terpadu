import React, { useState } from "react";
import {
  Activity,
  CreditCard,
  Database,
  FileSpreadsheet,
  KeyRound,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import type {
  Mahasiswa,
  Nilai,
  ParentAccessToken,
  TokenAccessLog,
  Ukt,
  User,
} from "../../types/sipadu";
import { formatTimestamp } from "../../services/sipaduService";
import type { CsvEntityType } from "../../services/csvImportService";
import { MetricCard } from "../common/MetricCard";
import { TokenTab } from "./TokenTab";
import { LogsTab } from "./LogsTab";
import { AcademicSummaryTab } from "./AcademicSummaryTab";
import { CsvImportTab } from "./CsvImportTab";

type AdminTabId = "tokens" | "logs" | "akademik" | "users" | "import";

interface AdminDashboardProps {
  mahasiswaList: Mahasiswa[];
  tokens: ParentAccessToken[];
  tokenLogs: TokenAccessLog[];
  nilaiList: Nilai[];
  uktList: Ukt[];
  userList: User[];
  onGenerateToken: (mahasiswaId: number) => Promise<string>;
  onRevokeToken: (tokenId: number) => Promise<void>;
  onUpdateUktStatus: (uktId: number, newStatus: Ukt["status"]) => Promise<void>;
  onSwitchToParentView: (mahasiswa: Mahasiswa) => void;
  onDataImported?: () => Promise<void> | void;
}

const ADMIN_TABS: {
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "tokens", label: "Manajemen Token Orang Tua", icon: KeyRound },
  { id: "logs", label: "Log Percobaan Akses", icon: Activity },
  { id: "akademik", label: "Data Akademik", icon: Database },
  { id: "users", label: "Kelola Akun Pengguna", icon: Users },
  { id: "import", label: "Import Data (CSV)", icon: FileSpreadsheet },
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
  onSwitchToParentView,
  onDataImported,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>("tokens");
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [preselectedMhsId, setPreselectedMhsId] = useState<number | null>(null);
  const [importEntity, setImportEntity] = useState<CsvEntityType>("mahasiswa");

  const activeTokensCount = tokens.filter((t) => t.is_active).length;
  const activeMhsCount = mahasiswaList.filter(
    (m) => m.status === "aktif",
  ).length;
  const lunasUktCount = uktList.filter((u) => u.status === "lunas").length;
  const uktLunasPercent =
    uktList.length > 0 ? Math.round((lunasUktCount / uktList.length) * 100) : 0;

  const handleOpenGenerateModal = (mahasiswaId: number | null = null) => {
    setActiveTab("tokens");
    setPreselectedMhsId(mahasiswaId);
    setShowGenerateModal(true);
  };

  const handleOpenImportTab = (entity: CsvEntityType = "mahasiswa") => {
    setImportEntity(entity);
    setActiveTab("import");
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
                Kelola hak akses token orang tua, pemantauan log keamanan, data
                akademik, akun pengguna, dan impor data Prodi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenImportTab("mahasiswa")}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2.5 rounded-xl font-semibold text-xs transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import CSV
            </button>

            <button
              type="button"
              disabled={mahasiswaList.length === 0}
              onClick={() => handleOpenGenerateModal(null)}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Generate Token Orang Tua
            </button>
          </div>
        </div>
      </div>

      {/* Admin Stats Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Token Akses Aktif"
          value={`${activeTokensCount} Token`}
          subtitle={`Dari total ${tokens.length} token diterbitkan`}
          colorTheme="purple"
          badge={{ text: "Terkendali", variant: "info" }}
          icon={<KeyRound className="w-6 h-6" />}
        />

        <MetricCard
          title="Total Mahasiswa"
          value={`${mahasiswaList.length} Mahasiswa`}
          subtitle={`${activeMhsCount} berstatus aktif`}
          colorTheme="blue"
          badge={{
            text:
              mahasiswaList.length > 0
                ? `${Math.round((activeMhsCount / mahasiswaList.length) * 100)}% Aktif`
                : "Kosong",
            variant: "success",
          }}
          icon={<Users className="w-6 h-6" />}
        />

        <MetricCard
          title="Log Keamanan Akses"
          value={`${tokenLogs.length} Percobaan`}
          subtitle="Audit log tercatat di pangkalan data"
          colorTheme="amber"
          badge={{ text: "Dipantau", variant: "warning" }}
          icon={<Activity className="w-6 h-6" />}
        />

        <MetricCard
          title="Kelunasan UKT Mahasiswa"
          value={`${uktLunasPercent}%`}
          subtitle={`${lunasUktCount} dari ${uktList.length} tagihan lunas`}
          colorTheme="emerald"
          badge={{
            text: uktList.length === 0 ? "Belum Ada Data" : "Tercatat",
            variant: "success",
          }}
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
                    ? "border-purple-600 text-purple-700 font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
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
      {activeTab === "tokens" && (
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
      {activeTab === "logs" && <LogsTab tokenLogs={tokenLogs} />}

      {/* Tab 3: Academic Summary (FR-10) */}
      {activeTab === "akademik" && (
        <AcademicSummaryTab
          mahasiswaList={mahasiswaList}
          nilaiList={nilaiList}
          onImportCsv={() => handleOpenImportTab("nilai")}
        />
      )}

      {/* Tab 4: User Management (FR-11) */}
      {activeTab === "users" && (
        <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Manajemen Akun Pengguna
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar akun login mahasiswa dan staf administrator fakultas
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleOpenImportTab("mahasiswa")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Mahasiswa CSV
            </button>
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
                    (m) => m.user_id === usr.id || m.nim === usr.username,
                  );
                  return (
                    <tr key={usr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {usr.id}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {usr.username}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {usr.role === "admin"
                          ? "Staf Akademik FST"
                          : (mhs?.nama ?? "—")}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            usr.role === "admin"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-blue-100 text-blue-800"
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

      {/* Tab 5: Import Data CSV */}
      {activeTab === "import" && (
        <CsvImportTab
          initialEntity={importEntity}
          onImportSuccess={onDataImported}
        />
      )}
    </div>
  );
};
