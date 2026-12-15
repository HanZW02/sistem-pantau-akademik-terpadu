import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { MessageCircle } from 'lucide-react';

type Props = {
  nim: string;
  nama: string;
  dosenPa: string | null;
};

function buatLinkWa(noHp: string | null, pesan: string) {
  let nomor = (noHp ?? '').replace(/\D/g, '');
  if (nomor.startsWith('0')) nomor = '62' + nomor.slice(1);
  else if (nomor.startsWith('8')) nomor = '62' + nomor;
  if (nomor.length < 10) return null; // kosong atau tidak valid
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`;
}

export default function ChatDosenPA({ nim, nama, dosenPa }: Props) {
  const [noWa, setNoWa] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true; // abaikan hasil lama kalau mahasiswa berganti
    setNoWa(null);
    setError('');
    setLoading(Boolean(dosenPa));
    if (!dosenPa) return;

    supabase
      .from('dosen')
      .select('no_wa')
      .eq('nama', dosenPa)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!aktif) return;
        if (error) {
          console.error(error);
          setError('Kontak dosen PA gagal dimuat. Coba muat ulang halaman.');
        } else {
          setNoWa(data?.no_wa ?? null);
        }
        setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [dosenPa]);

  if (!dosenPa) return <p>Dosen PA belum ditentukan.</p>;
  if (loading) return <p>Memuat kontak dosen PA…</p>;
  if (error) return <p className="error">{error}</p>;

  const pesan =
    `Assalamualaikum Bapak/Ibu, saya orang tua dari ${nama} (NIM ${nim}). ` +
    'Saya ingin berkonsultasi mengenai ';
  const link = buatLinkWa(noWa, pesan);

  if (!link) return <p>Kontak WhatsApp {dosenPa} belum tersedia.</p>;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition-colors hover:bg-emerald-500/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      Chat Dosen PA di WhatsApp
    </a>
  );
}