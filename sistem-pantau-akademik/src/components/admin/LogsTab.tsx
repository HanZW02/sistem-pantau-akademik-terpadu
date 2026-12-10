import React, { useMemo, useState } from 'react';
import { AlertTriangle, Search, ShieldCheck } from 'lucide-react';
import type { TokenAccessLog, TokenLogStatus } from '../../types/sipadu';
import { formatTimestamp } from '../../services/sipaduService';

interface LogsTabProps {
  tokenLogs: TokenAccessLog[];
}

const STATUS_BADGE: Record<TokenLogStatus, { label: string; className: string }> = {
  success: {
    label: 'SUCCESS (200)',
    className: 'bg-emerald-100 text-emerald-800',
  },
  revoked: {
    label: 'REVOKED (401)',
    className: 'bg-amber-100 text-amber-800',
  },
  expired: {
    label: 'EXPIRED (401)',
    className: 'bg-orange-100 text-orange-800',
  },
  invalid: {
    label: 'INVALID (401)',
    className: 'bg-rose-100 text-rose-800',
  },
};

export const LogsTab: React.FC<LogsTabProps> = ({ tokenLogs }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TokenLogStatus>('all');

  // Hitung percobaan gagal per IP (FR-02 / UC-10)
  const failedCountByIp = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of tokenLogs) {
      if (log.status !== 'success') {
        counts.set(log.ip_address, (counts.get(log.ip_address) ?? 0) + 1);
      }
    }
    return counts;
  }, [tokenLogs]);

  const flaggedIps = useMemo(
    () => Array.from(failedCountByIp.entries()).filter(([, count]) => count >= 5),
    [failedCountByIp]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tokenLogs.filter((log) => {
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      if (!q) return true;
      const haystack =
        `${log.ip_address} ${log.token_preview} ${log.user_agent} ${log.status}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [tokenLogs, searchQuery, statusFilter]);

  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Log Percobaan Akses Token (ENT-12)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit riwayat verifikasi token orang tua untuk mendeteksi percobaan tebakan masif per IP (FR-02 / UC-10).
          </p>
        </div>
        <span className="text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-full flex items-center gap-1.5 self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          Batas Proteksi: Maks. 5x Gagal / IP
        </span>
      </div>

      {flaggedIps.length > 0 && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Terdeteksi IP mencapai batas percobaan gagal:</span>{' '}
            {flaggedIps.map(([ip, count]) => `${ip} (${count}x)`).join(', ')}
          </div>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari IP, token preview, atau perangkat..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | TokenLogStatus)}
          className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
        >
          <option value="all">Semua Status ({tokenLogs.length})</option>
          <option value="success">Success</option>
          <option value="invalid">Invalid</option>
          <option value="revoked">Revoked</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Waktu Percobaan</th>
              <th className="py-3 px-4">Alamat IP</th>
              <th className="py-3 px-4">Token Digunakan</th>
              <th className="py-3 px-4">User Agent / Perangkat</th>
              <th className="py-3 px-4 text-center">Status Validasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  Belum ada catatan log akses token yang cocok.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const badge = STATUS_BADGE[log.status] ?? {
                  label: String(log.status).toUpperCase(),
                  className: 'bg-slate-100 text-slate-700',
                };
                const ipFailCount = failedCountByIp.get(log.ip_address) ?? 0;

                return (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {formatTimestamp(log.accessed_at)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      <span>{log.ip_address}</span>
                      {ipFailCount >= 5 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                          {ipFailCount}x gagal
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{log.token_preview}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={log.user_agent}>
                      {log.user_agent}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};