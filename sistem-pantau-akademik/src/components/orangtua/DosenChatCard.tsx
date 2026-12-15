import React from 'react';
import { MessageCircle, User } from 'lucide-react';
import type { Mahasiswa } from '../../types/sipadu';
import { waLink, type DosenKontak } from '../../lib/whatsapp';

interface DosenChatCardProps {
  mahasiswa: Mahasiswa;
  dosenPa?: DosenKontak;
}

export const DosenChatCard: React.FC<DosenChatCardProps> = ({ mahasiswa, dosenPa }) => {
  // null kalau dosen atau nomornya belum ada
  const waHref = waLink(
    dosenPa?.no_wa,
    `Yth. ${dosenPa?.nama ?? 'Bapak/Ibu Dosen'}, saya orang tua/wali dari ${mahasiswa.nama} (NIM ${mahasiswa.nim}). Saya ingin berkonsultasi mengenai perkembangan studi anak saya.`
  );

  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <User className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800">Hubungi Dosen Pembimbing Akademik</h3>
          {mahasiswa.dosen_pa ? (
            <p className="text-sm text-slate-600 mt-0.5">
              {dosenPa?.nama ?? mahasiswa.dosen_pa}
              {dosenPa?.nidn && <span className="text-slate-400"> • NIDN {dosenPa.nidn}</span>}
            </p>
          ) : (
            <p className="text-sm text-slate-500 mt-0.5">Dosen pembimbing akademik belum ditetapkan.</p>
          )}
          {mahasiswa.dosen_pa && !waHref && (
            <p className="text-xs text-slate-500 mt-1">
              Nomor WhatsApp dosen belum tersedia. Silakan hubungi admin fakultas.
            </p>
          )}
        </div>
      </div>

      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-xs transition-colors shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          Chat via WhatsApp
        </a>
      )}
    </div>
  );
};