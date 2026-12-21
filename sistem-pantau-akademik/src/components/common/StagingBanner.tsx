import React from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';

const PRODUCTION_HOSTNAME = 'sistem-pantau-akademik-terpadu.netlify.app';
const PRODUCTION_URL = 'https://sistem-pantau-akademik-terpadu.netlify.app/';

export const StagingBanner: React.FC = () => {
  const isProduction =
    typeof window !== 'undefined' &&
    window.location.hostname === PRODUCTION_HOSTNAME &&
    import.meta.env.VITE_APP_ENV !== 'staging';

  if (isProduction) return null;

  return (
    <div
      role="status"
      className="bg-amber-400 text-amber-950 border-b border-amber-500/60 px-4 py-2 text-xs sm:text-sm font-medium z-50 relative"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center flex-wrap">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-900" />
        <span>
          <strong>Situs uji coba (staging).</strong> Data di sini hanya untuk pengujian dan bisa dihapus kapan saja. Situs resmi:{' '}
          <a
            href={PRODUCTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold underline underline-offset-2 hover:text-amber-900"
          >
            sistem-pantau-akademik-terpadu.netlify.app
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </span>
      </div>
    </div>
  );
};
