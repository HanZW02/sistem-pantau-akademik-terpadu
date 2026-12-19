import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { Mahasiswa, ParentAccessToken } from '../../types/sipadu';
import { formatTimestamp, maskToken } from '../../services/sipaduService';
import { ConfirmModal } from '../common/ConfirmModal';
import { SearchableSelect, type SearchableOption } from '../common/SearchableSelect';

interface TokenTabProps {
  mahasiswaList: Mahasiswa[];
  tokens: ParentAccessToken[];
  showGenerateModal: boolean;
  preselectedMahasiswaId?: number | null;
  onOpenGenerateModal: (mahasiswaId?: number | null) => void;
  onCloseGenerateModal: () => void;
  onGenerateToken: (mahasiswaId: number) => Promise<string>;
  onRevokeToken: (tokenId: number) => Promise<void>;
  onSwitchToParentView: (mahasiswa: Mahasiswa) => void;
}

export const TokenTab: React.FC<TokenTabProps> = ({
  mahasiswaList,
  tokens,
  showGenerateModal,
  preselectedMahasiswaId = null,
  onOpenGenerateModal,
  onCloseGenerateModal,
  onGenerateToken,
  onRevokeToken,
  onSwitchToParentView,
}) => {
  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'revoked'>('all');

  // Generate modal internal state
  const [selectedMhsId, setSelectedMhsId] = useState<number | null>(preselectedMahasiswaId);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generatedResult, setGeneratedResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Revoke confirmation modal state
  const [revokeTarget, setRevokeTarget] = useState<{
    tokenId: number;
    mahasiswaNama: string;
  } | null>(null);
  const [revoking, setRevoking] = useState(false);

  // Sinkronkan preselectedMahasiswaId ketika modal dibuka dari luar (misal tombol cepat)
  React.useEffect(() => {
    if (showGenerateModal) {
      setSelectedMhsId(preselectedMahasiswaId ?? null);
      setGeneratedResult(null);
      setGenerateError(null);
      setCopied(false);
    }
  }, [showGenerateModal, preselectedMahasiswaId]);

  // Peta mahasiswa_id yang saat ini memiliki token aktif
  const activeTokenByMhsId = useMemo(() => {
    const map = new Map<number, ParentAccessToken>();
    for (const tok of tokens) {
      if (tok.is_active) map.set(tok.mahasiswa_id, tok);
    }
    return map;
  }, [tokens]);

  // Opsi SearchableSelect dinamis langsung dari database mahasiswaList
  const mahasiswaOptions: SearchableOption[] = useMemo(
    () =>
      mahasiswaList.map((m) => {
        const hasActive = activeTokenByMhsId.has(m.id);
        return {
          value: m.id,
          label: m.nama,
          sublabel: `NIM: ${m.nim} • Angkatan ${m.angkatan}`,
          searchText: `${m.nim} ${m.nama} ${m.angkatan}`,
          badge: hasActive
            ? { text: 'Sudah Punya Token', tone: 'amber' }
            : { text: 'Belum Ada Token', tone: 'emerald' },
        };
      }),
    [mahasiswaList, activeTokenByMhsId]
  );

  const selectedHasActiveToken = selectedMhsId != null && activeTokenByMhsId.has(selectedMhsId);

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tokens.filter((tok) => {
      if (statusFilter === 'active' && !tok.is_active) return false;
      if (statusFilter === 'revoked' && tok.is_active) return false;
      if (!q) return true;

      const mhs = mahasiswaList.find((m) => m.id === tok.mahasiswa_id) ?? tok.mahasiswa;
      const haystack = `${mhs?.nama ?? ''} ${mhs?.nim ?? ''} ${tok.token}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [tokens, mahasiswaList, searchQuery, statusFilter]);

  const handleGenerate = async () => {
    if (selectedMhsId == null) {
      setGenerateError('Silakan pilih mahasiswa terlebih dahulu.');
      return;
    }

    setGenerating(true);
    setGenerateError(null);
    try {
      const newToken = await onGenerateToken(selectedMhsId);
      setGeneratedResult(newToken);
      setCopied(false);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Gagal membuat token baru.');
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await onRevokeToken(revokeTarget.tokenId);
      setRevokeTarget(null);
    } finally {
      setRevoking(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setGenerateError('Gagal menyalin otomatis. Silakan salin teks token secara manual.');
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Daftar Token Akses Orang Tua (ENT-11)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Token unik bersifat read-only bagi orang tua tanpa akun. Token asli hanya tampil satu kali saat diterbitkan (SD-03a).
          </p>
        </div>

        <button
          type="button"
          disabled={mahasiswaList.length === 0}
          onClick={() => onOpenGenerateModal(null)}
          className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-3.5 h-3.5" />
          Generate Token Baru
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama mahasiswa atau NIM..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: `Semua (${tokens.length})` },
              { id: 'active', label: `Aktif (${tokens.filter((t) => t.is_active).length})` },
              { id: 'revoked', label: `Dicabut (${tokens.filter((t) => !t.is_active).length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === item.id
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Mahasiswa Terkait</th>
              <th className="py-3 px-4">Token (Tersamar)</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4">Dibuat Pada</th>
              <th className="py-3 px-4">Terakhir Digunakan</th>
              <th className="py-3 px-4 text-center">Aksi (FR-01)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredTokens.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  {tokens.length === 0
                    ? 'Belum ada token yang diterbitkan. Klik "Generate Token Baru" untuk memulai.'
                    : 'Tidak ada token yang sesuai dengan filter pencarian.'}
                </td>
              </tr>
            ) : (
              filteredTokens.map((tok) => {
                const mhs = mahasiswaList.find((m) => m.id === tok.mahasiswa_id) ?? tok.mahasiswa;
                return (
                  <tr key={tok.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {mhs?.nama ?? `Mahasiswa #${tok.mahasiswa_id}`}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        NIM: {mhs?.nim ?? '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-600">
                      {maskToken(tok.token)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {tok.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> AKTIF
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800"
                          title={tok.revoked_at ? `Dicabut pada ${formatTimestamp(tok.revoked_at)}` : undefined}
                        >
                          <XCircle className="w-3 h-3" /> DICABUT
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">
                      {formatTimestamp(tok.created_at)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">
                      {tok.last_used_at ? formatTimestamp(tok.last_used_at) : 'Belum pernah'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {tok.is_active && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevokeTarget({
                                tokenId: tok.id,
                                mahasiswaNama: mhs?.nama ?? `Mahasiswa #${tok.mahasiswa_id}`,
                              })
                            }
                            className="px-2.5 py-1 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Revoke / Cabut Token"
                          >
                            <Trash2 className="w-3 h-3" />
                            Revoke
                          </button>
                        )}
                        {mhs && (
                          <button
                            type="button"
                            onClick={() => onSwitchToParentView(mhs)}
                            className="px-2.5 py-1 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Buka Pratinjau Dashboard Orang Tua"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Pratinjau
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Generate Token Baru (FR-01, UC-03, SD-03a) */}
      {showGenerateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Generate Token Orang Tua</h3>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={onCloseGenerateModal}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer disabled:opacity-50"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Cari mahasiswa berdasarkan <strong>Nama</strong> atau <strong>NIM</strong>. Token menghubungkan orang tua secara <em>read-only</em> ke nilai, kehadiran, dan status UKT mahasiswa terkait.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pilih Mahasiswa Target (ENT-06):
              </label>
              <SearchableSelect
                options={mahasiswaOptions}
                value={selectedMhsId}
                onChange={(val) => {
                  setSelectedMhsId(val === null ? null : Number(val));
                  setGeneratedResult(null);
                  setGenerateError(null);
                }}
                placeholder="Cari & pilih mahasiswa..."
                searchPlaceholder="Ketik nama atau NIM mahasiswa..."
                emptyMessage="Mahasiswa tidak ditemukan di database."
                disabled={generating}
              />
            </div>

            {selectedHasActiveToken && !generatedResult && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Mahasiswa ini sudah memiliki <strong>token aktif</strong>. Menerbitkan token baru akan <strong>otomatis mencabut token lama</strong> (SD-03a).
                </span>
              </div>
            )}

            {generateError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {generateError}
              </div>
            )}

            {generatedResult ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Token Berhasil Disimpan! (Hanya tampil satu kali)
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-emerald-200 font-mono text-xs text-slate-900 break-all select-all">
                  {generatedResult}
                </div>

                <button
                  type="button"
                  onClick={() => copyToClipboard(generatedResult)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Token Berhasil Disalin!' : 'Salin Token Akses'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={generating || selectedMhsId === null}
                onClick={handleGenerate}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan ke Database...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    {selectedHasActiveToken ? 'Cabut Lama & Buat Token Baru' : 'Buat Token Sekarang'}
                  </>
                )}
              </button>
            )}

            <div className="pt-1">
              <button
                type="button"
                disabled={generating}
                onClick={onCloseGenerateModal}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors text-center cursor-pointer disabled:opacity-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Revoke (AD-03 / SD-03b) */}
      <ConfirmModal
        open={revokeTarget !== null}
        title="Cabut (Revoke) Token Orang Tua?"
        description={`Token akses orang tua untuk ${revokeTarget?.mahasiswaNama ?? ''} akan langsung dinonaktifkan dan tidak dapat dipakai lagi untuk melihat data akademik.`}
        confirmLabel="Ya, Cabut Token"
        variant="danger"
        loading={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
};