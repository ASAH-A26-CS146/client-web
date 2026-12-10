import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Flower2,
  MapPin,
  MessageSquare,
  ShoppingBag,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { AppRouteId } from '../../types/canvas.types';
import { HomeFeatureGuide } from './HomeFeatureGuide';

interface StudioStation {
  routeId: AppRouteId;
  tagNumber: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  handNote: string;
  description: string;
  ctaLabel: string;
  spanClass: string;
  accentBg: string;
}

interface HeroHeadlineItem {
  prefix: string;
  highlight: string;
  suffix: string;
  accentStyle: 'blush' | 'stroke';
}

const HERO_HEADLINES: HeroHeadlineItem[] = [
  {
    prefix: 'Dirangkai pelan, ',
    highlight: 'dikenang',
    suffix: ' lama',
    accentStyle: 'blush',
  },
  {
    prefix: 'Taman kecil, ',
    highlight: 'dari jemari',
    suffix: '',
    accentStyle: 'stroke',
  },
  {
    prefix: 'Satu buket, ',
    highlight: 'satu cerita',
    suffix: '',
    accentStyle: 'blush',
  },
];

const STUDIO_STATIONS: StudioStation[] = [
  {
    routeId: 'bloomcraft',
    tagNumber: 'Meja 01 — Rangkai Sendiri',
    icon: Flower2,
    title: '2D Custom Bouquet Builder',
    handNote: 'pilih tangkai, warna wrapping & pita!',
    description:
      'Padukan sendiri tangkai bunga, pilihan kertas wrapping, dan aksesori dengan estimasi harga langsung sebelum dikirim ke WhatsApp.',
    ctaLabel: 'Mulai merangkai',
    spanClass: 'md:col-span-7',
    accentBg: 'bg-[#fcf9f4]',
  },
  {
    routeId: 'katalog',
    tagNumber: 'Meja 02 — Koleksi Siap Kirim',
    icon: ShoppingBag,
    title: 'Katalog Buket Kembang Berseri',
    handNote: 'awet selamanya, tidak pernah layu',
    description:
      'Rangkaian bunga siap pesan untuk wisuda, sidang skripsi, ulang tahun, atau hadiah kejutan.',
    ctaLabel: 'Lihat koleksi',
    spanClass: 'md:col-span-5',
    accentBg: 'bg-[#f4ece0]/85',
  },
  {
    routeId: 'chatbot',
    tagNumber: 'Meja 03 — Konsultasi Cepat',
    icon: MessageSquare,
    title: 'Rekomendasi Acara & Anggaran',
    handNote: 'dibantu asisten pintar studio',
    description:
      'Bingung menentukan jumlah tangkai atau palet warna? Ceritakan momen dan budgetmu untuk saran buket yang pas.',
    ctaLabel: 'Tanya rekomendasi',
    spanClass: 'md:col-span-5',
    accentBg: 'bg-[#f4ece0]/85',
  },
  {
    routeId: 'workshop',
    tagNumber: 'Meja 04 — Kelas Kriya',
    icon: Calendar,
    title: 'Workshop Melilit Bunga Kawat',
    handNote: 'alat & kawat bulu disediakan',
    description:
      'Belajar membentuk kelopak, melilit tangkai, dan membungkus buket buatan tanganmu sendiri bersama tim Kembang Berseri.',
    ctaLabel: 'Cek jadwal kelas',
    spanClass: 'md:col-span-7',
    accentBg: 'bg-[#fcf9f4]',
  },
];

const TypedHandNote: React.FC<{
  text: string;
  delayMs?: number;
  className?: string;
}> = ({ text, delayMs = 250, className = '' }) => {
  const [visibleLen, setVisibleLen] = useState(0);

  useEffect(() => {
    let intervalId: number | undefined;
    const startTimer = window.setTimeout(() => {
      let i = 0;
      intervalId = window.setInterval(() => {
        i += 1;
        setVisibleLen(i);
        if (i >= text.length && intervalId) {
          window.clearInterval(intervalId);
        }
      }, 65);
    }, delayMs);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [text, delayMs]);

  return (
    <span className={className}>
      {text.slice(0, visibleLen)}
      {visibleLen < text.length && (
        <span className="inline-block w-[1.5px] h-3.5 bg-[#8c5a60] ml-0.5 align-middle animate-pulse" />
      )}
    </span>
  );
};

const FuzzyWireBouquetIllustration: React.FC = () => (
  <div className="buket-kawat-hero relative w-[295px] sm:w-[360px] lg:w-[410px] select-none">
    {/* Kartu kertas miring halus di belakang ilustrasi */}
    <div
      aria-hidden="true"
      className="absolute inset-3 -rotate-2 rounded-2xl border border-[#dfd5c7] bg-[#fcf9f4] shadow-[4px_6px_0px_#e6ddd0]"
    />

    <div className="relative z-10 px-4 pt-4 pb-5">
      <svg
        viewBox="0 0 320 330"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Ilustrasi buket bunga peony kawat berbulu warna blush dengan tangkai hijau sage"
      >
        <defs>
          <filter id="kawat-bulu-home" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.085"
              numOctaves="3"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3.2"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        {/* Tangkai & daun kawat hijau sage */}
        <g filter="url(#kawat-bulu-home)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M126 142 C136 198, 152 246, 160 302" stroke="#5e735c" strokeWidth="5.5" />
          <path d="M196 134 C184 192, 170 244, 162 302" stroke="#4f644d" strokeWidth="5.5" />
          <path d="M162 112 C160 176, 162 240, 161 304" stroke="#3f523e" strokeWidth="6" />

          {/* Daun kawat kiri */}
          <path
            d="M142 204 C106 184, 78 194, 68 214 C94 222, 120 218, 142 204 Z"
            fill="#8ba188"
            stroke="#3f523e"
            strokeWidth="3"
          />
          {/* Daun kawat kanan */}
          <path
            d="M180 220 C216 202, 242 212, 252 232 C226 238, 200 232, 180 220 Z"
            fill="#8ba188"
            stroke="#3f523e"
            strokeWidth="3"
          />
          {/* Pita pengikat tangkai */}
          <path
            d="M146 254 Q161 262 176 254 M158 258 C142 272, 134 282, 128 292 M164 258 C180 272, 188 282, 194 292"
            stroke="#c98b93"
            strokeWidth="4"
          />
        </g>

        {/* Kelopak bunga kawat berbulu */}
        <g filter="url(#kawat-bulu-home)">
          {/* Bunga kiri - blush lembut */}
          <g transform="translate(116, 128) rotate(-14)">
            <ellipse cx="-18" cy="4" rx="26" ry="20" fill="#e8c3c7" stroke="#c98b93" strokeWidth="3.5" />
            <ellipse cx="18" cy="4" rx="26" ry="20" fill="#dfb3b8" stroke="#c98b93" strokeWidth="3.5" />
            <ellipse cx="0" cy="-10" rx="28" ry="22" fill="#f2d8db" stroke="#c98b93" strokeWidth="3.5" />
            <circle cx="0" cy="4" r="13" fill="#d3969e" stroke="#b3727b" strokeWidth="3" />
          </g>

          {/* Bunga kanan - krem mawar */}
          <g transform="translate(204, 122) rotate(15)">
            <ellipse cx="-16" cy="4" rx="24" ry="18" fill="#edd3c4" stroke="#c7957e" strokeWidth="3.5" />
            <ellipse cx="16" cy="4" rx="24" ry="18" fill="#e5c2b0" stroke="#c7957e" strokeWidth="3.5" />
            <ellipse cx="0" cy="-9" rx="25" ry="20" fill="#f6e3d8" stroke="#c7957e" strokeWidth="3.5" />
            <circle cx="0" cy="4" r="11" fill="#d99f89" stroke="#b57963" strokeWidth="2.5" />
          </g>

          {/* Bunga utama tengah - Peony Blush */}
          <g transform="translate(162, 92)">
            <ellipse cx="-26" cy="8" rx="34" ry="26" transform="rotate(-18 -26 8)" fill="#e6bec3" stroke="#c98b93" strokeWidth="4" />
            <ellipse cx="26" cy="8" rx="34" ry="26" transform="rotate(18 26 8)" fill="#dfb3b8" stroke="#c98b93" strokeWidth="4" />
            <ellipse cx="0" cy="-12" rx="38" ry="28" fill="#f3d9dc" stroke="#c98b93" strokeWidth="4" />
            <circle cx="0" cy="8" r="18" fill="#d598a0" stroke="#b6747d" strokeWidth="3.5" />
            <circle cx="0" cy="8" r="6" fill="#ebd2a6" stroke="#8f6d43" strokeWidth="2" />
          </g>
        </g>
      </svg>

      {/* Tag kerajinan tangan */}
      <div className="mt-1 flex items-center justify-between gap-2 rounded-md border border-[#dfd5c7] bg-[#f7f1e7] px-3 py-1.5 text-xs text-[#26221e]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2 w-2 rounded-full bg-[#c98b93]" />
          Buket No. 03 — Peony Blush
        </span>
        <span className="font-hand text-base text-[#5e735c] leading-none">
          Mekar tanpa musim.
        </span>
      </div>
    </div>
  </div>
);

export const HomeView: React.FC = () => {
  const { setActiveRoute, storeSettings } = useCanvasContext();

  const studioAddress = storeSettings?.storeProfile.studioAddress?.trim();
  const operationalHours = storeSettings?.storeProfile.operationalHours?.trim();

  // Animasi typewriter berganti kalimat lembut
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Parallax lembut dari mouse & scroll
  const [parallax, setParallax] = useState({ mx: 0, my: 0, sy: 0 });

  const currentHeadline = HERO_HEADLINES[headlineIndex];
  const fullHeadline = `${currentHeadline.prefix}${currentHeadline.highlight}${currentHeadline.suffix}`;

  useEffect(() => {
    let timerId: number;

    if (!isDeleting && typedCount < fullHeadline.length) {
      timerId = window.setTimeout(() => {
        setTypedCount((prev) => prev + 1);
      }, 65);
    } else if (!isDeleting && typedCount === fullHeadline.length) {
      timerId = window.setTimeout(() => {
        setIsDeleting(true);
      }, 2100);
    } else if (isDeleting && typedCount > 0) {
      timerId = window.setTimeout(() => {
        setTypedCount((prev) => prev - 1);
      }, 32);
    } else if (isDeleting && typedCount === 0) {
      setIsDeleting(false);
      setHeadlineIndex((prev) => (prev + 1) % HERO_HEADLINES.length);
    }

    return () => window.clearTimeout(timerId);
  }, [typedCount, isDeleting, fullHeadline]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      const mx = (e.clientX / window.innerWidth - 0.5) * 2;
      const my = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax((prev) => ({ ...prev, mx, my }));
    };

    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement | null;
      const sy = el && typeof el.scrollTop === 'number' ? el.scrollTop : window.scrollY || 0;
      setParallax((prev) => ({ ...prev, sy }));
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);

  const pEnd = currentHeadline.prefix.length;
  const hEnd = pEnd + currentHeadline.highlight.length;

  const partPrefix = fullHeadline.slice(0, Math.min(typedCount, pEnd));
  const partHighlight =
    typedCount > pEnd ? fullHeadline.slice(pEnd, Math.min(typedCount, hEnd)) : '';
  const partSuffix = typedCount > hEnd ? fullHeadline.slice(hEnd) : '';

  const scrollDrift = Math.min(parallax.sy * 0.07, 26);

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain overflow-x-hidden bg-transparent text-[#26221e] px-4 py-5 sm:px-6 sm:py-8 pb-10 select-text">
      {/* Hiasan Mengambang Terukur & Ber-Parallax Lembut */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        {/* Lilitan kawat & bunga kecil kiri atas */}
        <svg
          viewBox="0 0 76 76"
          style={{
            transform: `translate3d(${parallax.mx * -10}px, ${parallax.my * -7 - scrollDrift * 0.4}px, 0)`,
          }}
          className="hiasan-apung-lambat transition-transform duration-300 ease-out w-14 h-14 absolute top-5 left-3 sm:left-8 opacity-85"
        >
          <path
            d="M12 60 C24 50, 28 30, 42 20 C52 13, 62 20, 58 32 C54 41, 42 38, 40 28"
            fill="none"
            stroke="#5e735c"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="46" cy="22" r="6.5" fill="#dfb3b8" stroke="#c98b93" strokeWidth="1.5" />
        </svg>

        {/* Daun & kelopak kecil di dekat atas tengah */}
        <svg
          viewBox="0 0 56 46"
          style={{
            transform: `translate3d(${parallax.mx * 12}px, ${parallax.my * -9 - scrollDrift * 0.5}px, 0)`,
          }}
          className="hiasan-apung-sedang transition-transform duration-300 ease-out w-11 h-10 absolute top-7 right-[32%] lg:right-[42%] opacity-80"
        >
          <path
            d="M8 36 C16 14, 36 8, 48 14 C40 28, 24 36, 8 36 Z"
            fill="#8ba188"
            stroke="#5e735c"
            strokeWidth="1.6"
          />
        </svg>

        {/* Stempel kecil "100% handmade" */}
        <div
          style={{
            transform: `translate3d(${parallax.mx * 8}px, ${parallax.my * 7 - scrollDrift * 0.3}px, 0) rotate(6deg)`,
          }}
          className="hiasan-apung-pelan transition-transform duration-300 ease-out hidden sm:flex flex-col items-center justify-center w-20 h-20 rounded-full border-[1.8px] border-dashed border-[#5e735c] bg-[#fcf9f4]/80 text-[#3f523e] absolute top-[43%] left-6 lg:left-10 opacity-90"
        >
          <span className="text-[10px] font-bold tracking-wider uppercase">100%</span>
          <span className="font-hand text-base leading-none text-[#8c5a60]">handmade</span>
        </div>

        {/* Panah tangan kecil menunjuk ke buket */}
        <svg
          viewBox="0 0 84 48"
          style={{
            transform: `translate3d(${parallax.mx * -11}px, ${parallax.my * 8 - scrollDrift * 0.45}px, 0)`,
          }}
          className="hiasan-apung-sedang transition-transform duration-300 ease-out hidden md:block w-18 h-11 absolute top-20 right-[34%] lg:right-[37%] opacity-85"
        >
          <path
            d="M8 14 C32 8, 56 16, 72 30"
            fill="none"
            stroke="#8c5a60"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M62 32 L73 31 L70 21"
            fill="none"
            stroke="#8c5a60"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Tulisan tangan kecil mengambang di sekitar hero */}
        <div
          style={{
            transform: `translate3d(${parallax.mx * -9}px, ${parallax.my * -6 - scrollDrift * 0.35}px, 0) rotate(-5deg)`,
          }}
          className="hiasan-apung-lambat transition-transform duration-300 ease-out font-hand text-lg text-[#5e735c] absolute top-6 left-20 sm:left-28 opacity-90"
        >
          <TypedHandNote text="dibuat dengan tangan" delayMs={200} />
        </div>

        <div
          style={{
            transform: `translate3d(${parallax.mx * 10}px, ${parallax.my * 6 - scrollDrift * 0.4}px, 0) rotate(4deg)`,
          }}
          className="hiasan-apung-pelan transition-transform duration-300 ease-out font-hand text-lg text-[#8c5a60] absolute top-[39%] left-[44%] lg:left-[48%] hidden sm:block opacity-90"
        >
          <TypedHandNote text="tak pernah layu" delayMs={850} />
        </div>

        <div
          style={{
            transform: `translate3d(${parallax.mx * -12}px, ${parallax.my * -8 - scrollDrift * 0.5}px, 0) rotate(-4deg)`,
          }}
          className="hiasan-apung-sedang transition-transform duration-300 ease-out font-hand text-lg text-[#5e735c] absolute top-8 right-10 lg:right-20 hidden sm:block opacity-90"
        >
          <TypedHandNote text="tak ada dua yang sama" delayMs={1350} />
        </div>

        <div
          style={{
            transform: `translate3d(${parallax.mx * 8}px, ${parallax.my * -6 - scrollDrift * 0.3}px, 0) rotate(5deg)`,
          }}
          className="hiasan-apung-lambat transition-transform duration-300 ease-out font-hand text-lg text-[#8c5a60] absolute top-[45%] right-8 lg:right-14 hidden lg:block opacity-90"
        >
          <TypedHandNote text="untuk orang tersayang" delayMs={1850} />
        </div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto space-y-6 sm:space-y-8">
        {/* Hero Asimetris: Kiri Typewriter & CTA, Kanan Buket Kawat Berbulu Menjulur */}
        <section className="relative overflow-hidden rounded-2xl border border-[#dfd5c7] bg-[#fcf9f4] p-5 sm:p-8 lg:p-10 shadow-[0_6px_24px_-12px_rgba(38,34,30,0.12)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
            {/* Kolom Kiri (7 kolom di desktop) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#c98b93]/40 bg-[#dfb3b8]/25 px-3 py-1 text-[11px] sm:text-xs font-medium tracking-wide text-[#5a353a]">
                  Bloomcraft AI - Kembang Berseri
                </span>
                <span className="font-hand text-lg sm:text-xl text-[#5e735c]">
                  ~ bunga kawat bulu buatan tangan
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#26221e] leading-[1.15] min-h-[4.2rem] sm:min-h-[6.2rem]">
                <span>{partPrefix}</span>
                {partHighlight && (
                  <span
                    className={
                      currentHeadline.accentStyle === 'blush'
                        ? 'rounded-[6px] bg-[#dfb3b8]/55 px-1.5 py-0.5 text-[#5a2f36] box-decoration-clone'
                        : 'underline decoration-[#5e735c] decoration-[3px] underline-offset-[6px] text-[#3f523e]'
                    }
                  >
                    {partHighlight}
                  </span>
                )}
                <span>{partSuffix}</span>
                <span className="kursor-typewriter" aria-hidden="true" />
              </h1>

              <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-[#5c5349] max-w-xl">
              Untuk rasa yang ingin dirayakan, lewat bunga yang{" "}
              <span className="bg-gradient-to-t from-[#f6d5dc] from-50% to-transparent to-50% px-0.5">
              terus berseri.
              </span>
              Pesan sekarang.
              </p>

              {/* Dua Tombol CTA Utama */}
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveRoute('katalog')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5e735c] hover:bg-[#4e614c] active:scale-[0.99] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-[#fcf9f4] shadow-xs transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Lihat Katalog</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveRoute('bloomcraft')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#c98b93] bg-[#dfb3b8]/35 hover:bg-[#dfb3b8]/55 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-[#26221e] transition-colors cursor-pointer"
                >
                  <Flower2 className="w-4 h-4 text-[#7a3f47]" />
                  <span>Rangkai Buketmu</span>
                  <ArrowUpRight className="w-4 h-4 text-[#5e735c]" />
                </button>
              </div>
            </div>

            {/* Kolom Kanan (5 kolom di desktop): Buket Kawat Berbulu Sebagian Keluar Tepi */}
            <div
              style={{
                transform: `translate3d(${parallax.mx * 6}px, ${parallax.my * 5 - scrollDrift * 0.25}px, 0)`,
              }}
              className="lg:col-span-5 flex items-center justify-center lg:justify-end -mr-8 sm:-mr-14 lg:-mr-20 -mb-8 sm:-mb-12 lg:-mb-14 transition-transform duration-300 ease-out"
            >
              <FuzzyWireBouquetIllustration />
            </div>
          </div>
        </section>

        {/* Peta Meja Kerja Studio (Bento Asimetris 7-5 / 5-7) */}
        <section aria-label="Area layanan studio Kembang Berseri" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#26221e]">
              Mulai dari Sudut Studio Mana?
            </h2>
            <span className="font-hand text-lg text-[#8c5a60]">
              Ketuk salah satu meja untuk mencoba
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {STUDIO_STATIONS.map((station) => {
              const Icon = station.icon;
              return (
                <button
                  key={station.routeId}
                  type="button"
                  onClick={() => setActiveRoute(station.routeId)}
                  className={`group text-left rounded-2xl border border-[#dfd5c7] ${station.accentBg} hover:border-[#c98b93] hover:shadow-[0_8px_20px_-10px_rgba(38,34,30,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c]/40 transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between gap-4 cursor-pointer ${station.spanClass}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-md border border-[#dfd5c7] bg-[#fcf9f4] px-2.5 py-0.5 text-[11px] font-medium text-[#5c5349]">
                        {station.tagNumber}
                      </span>
                      <div className="w-8 h-8 rounded-full border border-[#dfd5c7] bg-[#fcf9f4] flex items-center justify-center text-[#5e735c] group-hover:bg-[#dfb3b8]/25 group-hover:text-[#26221e] transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-base sm:text-lg font-semibold text-[#26221e] leading-snug">
                        {station.title}
                      </h3>
                      <p className="font-hand text-base sm:text-lg text-[#5e735c] -mt-0.5">
                        {station.handNote}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm text-[#5c5349] leading-relaxed">
                      {station.description}
                    </p>
                  </div>

                  <div className="pt-1 flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#3f523e] group-hover:text-[#9c5a63] transition-colors">
                    <span>{station.ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <HomeFeatureGuide />

        {/* Catatan Studio (Alamat & Jam Operasional dari storeSettings backend) */}
        {(studioAddress || operationalHours) && (
          <section
            aria-label="Catatan studio Kembang Berseri"
            className="rounded-xl border border-dashed border-[#cbbba7] bg-[#fcf9f4]/90 px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs sm:text-sm text-[#5c5349]"
          >
            {studioAddress && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#5e735c] shrink-0 mt-0.5" />
                <span>{studioAddress}</span>
              </div>
            )}
            {operationalHours && (
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#c98b93] shrink-0 mt-0.5" />
                <span>{operationalHours}</span>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};