import React, { useId } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';

const INSTAGRAM_HANDLE = '@kembangberseri';
const INSTAGRAM_URL = 'https://instagram.com/kembangberseri';
const TIKTOK_HANDLE = '@kembangberseri';
const TIKTOK_URL = 'https://tiktok.com/@kembangberseri';

const TikTokGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

const FooterAnimatedLink: React.FC<{
  href: string;
  children: React.ReactNode;
}> = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="group/link inline-flex items-center gap-1 min-h-[44px] py-1 text-[11px] sm:text-sm font-medium text-[#26221e] hover:text-[#7a3f47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] rounded-sm transition-colors"
  >
    <span className="relative">
      {children}
      <span
        aria-hidden="true"
        className="block h-[1px] w-full max-w-0 bg-[#c98b93] transition-all duration-300 ease-out group-hover/link:max-w-full group-focus-visible/link:max-w-full motion-reduce:transition-none"
      />
    </span>
    <ArrowUpRight
      aria-hidden="true"
      className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#5e735c] transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 motion-reduce:transition-none shrink-0"
    />
  </a>
);

export const StudioSocialFooter: React.FC = () => {
  const { storeSettings } = useCanvasContext();
  const uid = useId().replace(/:/g, '');
  const wireFilterId = `footer-pipe-wire-${uid}`;

  const studioAddress = storeSettings?.storeProfile.studioAddress?.trim();
  const operationalHours = storeSettings?.storeProfile.operationalHours?.trim();
  const currentYear = new Date().getFullYear();

  return (
    <footer
      aria-label="Penutup surat dan informasi Kembang Berseri"
      className="relative w-full max-w-5xl mx-auto pt-2 sm:pt-4 pb-4 sm:pb-6 overflow-x-clip text-[#26221e]"
    >
      {/* Definisi kawat bulu pink bergelombang halus */}
      <svg width="0" height="0" className="sr-only" aria-hidden="true">
        <defs>
          <filter id={wireFilterId} x="-15%" y="-25%" width="130%" height="150%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.13"
              numOctaves="2"
              seed="19"
              result="wireNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="wireNoise"
              scale="2.2"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Garis pemisah kawat bulu pink meliuk di atas footer */}
      <div className="relative mb-4 sm:mb-9">
        <svg
          viewBox="0 0 1000 44"
          aria-hidden="true"
          className="w-full h-5 sm:h-11 overflow-visible pointer-events-none select-none"
        >
          <path
            d="M 0 24 C 145 8, 285 38, 455 20 C 635 2, 795 36, 1000 18"
            fill="none"
            stroke="#c98b93"
            strokeWidth="4.5"
            strokeLinecap="round"
            filter={`url(#${wireFilterId})`}
          />
        </svg>
        <span className="font-hand text-sm sm:text-lg text-[#5e735c] block text-right pr-0.5 -mt-0.5 sm:-mt-1">
          terima kasih sudah berkunjung
        </span>
      </div>

      {/* Ilustrasi bunga line-art kecil ber-opacity rendah di sudut kanan bawah */}
      <svg
        viewBox="0 0 140 160"
        aria-hidden="true"
        className="pointer-events-none select-none hidden sm:block absolute -right-3 bottom-8 w-28 lg:w-32 h-auto text-[#5e735c] opacity-[0.14] z-0"
      >
        <path
          d="M78 152 C74 112, 86 76, 68 42"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M74 106 C52 98, 38 82, 34 64 C52 68, 66 82, 74 106 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <circle cx="66" cy="36" r="14" fill="none" stroke="#c98b93" strokeWidth="1.15" />
        <circle cx="66" cy="36" r="5" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Komposisi asimetris: kalimat penutup di kiri, daftar info bergaya editorial di kanan */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-y-3.5 sm:gap-y-6 md:gap-x-10 items-start pb-4 sm:pb-8 border-b border-[#dfd5c7]">
        <div className="md:col-span-6 space-y-1 sm:space-y-2.5">
          <p className="font-display text-lg sm:text-3xl lg:text-[32px] font-semibold text-[#26221e] leading-[1.2] tracking-tight">
            Sampai jumpa di{' '}
            <span className="bg-[#dfb3b8]/45 px-1 sm:px-1.5 py-0.5 text-[#26221e]">
              buket
            </span>{' '}
            berikutnya.
          </p>

          <p className="font-hand text-lg sm:text-3xl text-[#5e735c] -rotate-2 inline-block">
            Kembang Berseri
          </p>
        </div>

        <dl className="md:col-span-6 md:max-w-md md:ml-auto w-full divide-y divide-dotted divide-[#dfd5c7] text-[11px] sm:text-sm">
          {studioAddress && (
            <div className="py-1.5 sm:py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
              <dt className="text-[10px] sm:text-[11px] font-light uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#5c5349] shrink-0">
                Alamat
              </dt>
              <dd className="text-[#26221e] sm:text-right leading-snug sm:leading-relaxed">
                {studioAddress}
              </dd>
            </div>
          )}

          {operationalHours && (
            <div className="py-1.5 sm:py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
              <dt className="text-[10px] sm:text-[11px] font-light uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#5c5349] shrink-0">
                Jam Buka
              </dt>
              <dd className="text-[#26221e] sm:text-right leading-snug sm:leading-relaxed">
                {operationalHours}
              </dd>
            </div>
          )}

          <div className="py-1 sm:py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4">
            <dt className="text-[10px] sm:text-[11px] font-light uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#5c5349] shrink-0">
              Ikuti Kami
            </dt>
            <dd className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-0.5 sm:justify-end">
              <FooterAnimatedLink href={INSTAGRAM_URL}>
                <span>Instagram {INSTAGRAM_HANDLE}</span>
              </FooterAnimatedLink>

              <FooterAnimatedLink href={TIKTOK_URL}>
                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                  <TikTokGlyph className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#5e735c]" />
                  <span>TikTok {TIKTOK_HANDLE}</span>
                </span>
              </FooterAnimatedLink>
            </dd>
          </div>
        </dl>
      </div>

      {/* Baris paling bawah: copyright otomatis */}
      <div className="relative z-10 pt-2 sm:pt-3 flex items-center justify-between gap-4 text-[11px] sm:text-xs text-[#5c5349]">
        <p>© {currentYear} Kembang Berseri</p>
      </div>
    </footer>
  );
};