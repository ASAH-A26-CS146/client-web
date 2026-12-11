import React, { useEffect, useId, useRef, useState } from 'react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { AppRouteId } from '../../types/canvas.types';

interface StudioStation {
  routeId: AppRouteId;
  tagNumber: string;
  title: string;
  handNote: string;
  description: string;
  ctaLabel: string;
}

const STUDIO_STATIONS: StudioStation[] = [
  {
    routeId: 'bloomcraft',
    tagNumber: 'Meja 01 — Rangkai Sendiri',
    title: '2D Custom Bouquet Builder',
    handNote: 'pilih tangkai, warna wrapping & pita!',
    description:
      'Padukan sendiri tangkai bunga, pilihan kertas wrapping, dan aksesori dengan estimasi harga langsung sebelum dikirim ke WhatsApp.',
    ctaLabel: 'Mulai merangkai',
  },
  {
    routeId: 'katalog',
    tagNumber: 'Meja 02 — Koleksi Siap Kirim',
    title: 'Katalog Buket Kembang Berseri',
    handNote: 'berbagai jenis buket cantik untukmu.',
    description:
      'Rangkaian bunga siap pesan untuk wisuda, sidang skripsi, ulang tahun, atau hadiah kejutan.',
    ctaLabel: 'Lihat koleksi',
  },
  {
    routeId: 'chatbot',
    tagNumber: 'Meja 03 — Konsultasi Cepat',
    title: 'Rekomendasi Acara & Anggaran',
    handNote: 'dibantu asisten pintar studio',
    description:
      'Bingung menentukan jumlah tangkai atau palet warna? Ceritakan momen dan budgetmu untuk saran buket yang pas.',
    ctaLabel: 'Tanya rekomendasi',
  },
  {
    routeId: 'workshop',
    tagNumber: 'Meja 04 — Kelas Kriya',
    title: 'Workshop Melilit Bunga Kawat',
    handNote: 'alat & kawat bulu disediakan',
    description:
      'Belajar membentuk kelopak, melilit tangkai, dan membungkus buket buatan tanganmu sendiri bersama tim Kembang Berseri.',
    ctaLabel: 'Cek jadwal kelas',
  },
];

const WireKnotBadge: React.FC<{ num: string }> = ({ num }) => (
  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-[#c98b93] bg-[#fcf9f4] text-[11px] font-semibold text-[#5a2f36] tabular-nums shrink-0">
    {num}
  </span>
);

const CraftUnderlineCta: React.FC<{ label: string }> = ({ label }) => (
  <span className="inline-flex flex-col items-start min-h-[28px] justify-center text-xs sm:text-sm font-medium text-[#3f523e] group-hover:text-[#7a3f47] group-focus-visible:text-[#7a3f47] transition-colors">
    <span>{label}</span>
    <span
      aria-hidden="true"
      className="block h-[1px] w-full max-w-0 bg-[#c98b93] transition-all duration-300 ease-out group-hover:max-w-full group-focus-visible:max-w-full motion-reduce:transition-none"
    />
  </span>
);

export const StudioStationsGrid: React.FC = () => {
  const { setActiveRoute } = useCanvasContext();
  const uid = useId().replace(/:/g, '');
  const fuzzyWireFilterId = `pink-pipe-cleaner-${uid}`;
  const tornSketchClipId = `torn-sketch-${uid}`;

  const sectionRef = useRef<HTMLElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);

  const [wireProgress, setWireProgress] = useState(0);
  const [activeMobileIdx, setActiveMobileIdx] = useState(0);
  const [tappedMobileRoute, setTappedMobileRoute] = useState<AppRouteId | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePref = () => setPrefersReducedMotion(mq.matches);
    updatePref();
    mq.addEventListener('change', updatePref);
    return () => mq.removeEventListener('change', updatePref);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setWireProgress(1);
      return;
    }

    let rafId: number | null = null;

    const computeScrollProgress = () => {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.88;
      const end = -rect.height * 0.35;
      const raw = (start - rect.top) / Math.max(start - end, 1);
      setWireProgress(Math.min(Math.max(raw, 0.08), 1));
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(computeScrollProgress);
      }
    };

    computeScrollProgress();
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
    };
  }, [prefersReducedMotion]);

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const child = track.firstElementChild as HTMLElement | null;
    const step = child ? child.getBoundingClientRect().width + 14 : 260;
    const idx = Math.round(track.scrollLeft / Math.max(step, 1));
    setActiveMobileIdx(Math.min(Math.max(idx, 0), STUDIO_STATIONS.length - 1));
  };

  const handleStationClick = (station: StudioStation, isMobile: boolean) => {
    if (isMobile && tappedMobileRoute !== station.routeId) {
      setTappedMobileRoute(station.routeId);
      return;
    }
    setActiveRoute(station.routeId);
  };

  const s01 = STUDIO_STATIONS[0];
  const s02 = STUDIO_STATIONS[1];
  const s03 = STUDIO_STATIONS[2];
  const s04 = STUDIO_STATIONS[3];

  const pathLength = 1320;
  const dashOffset = pathLength * (1 - wireProgress);

  return (
    <section
      ref={sectionRef}
      aria-label="Area layanan studio Kembang Berseri"
      className="relative w-full max-w-5xl mx-auto py-4 sm:py-8 text-[#26221e]"
    >
      {/* Definisi SVG: kawat bulu pink bertekstur & potongan tepi kertas pola */}
      <svg width="0" height="0" className="sr-only" aria-hidden="true">
        <defs>
          <filter id={fuzzyWireFilterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.14"
              numOctaves="2"
              seed="7"
              result="fuzz"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="fuzz"
              scale="2.4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          <clipPath id={tornSketchClipId} clipPathUnits="objectBoundingBox">
            <path d="M0.01,0.02 L0.28,0.005 L0.56,0.03 L0.82,0.01 L0.99,0.035 L0.98,0.34 L0.995,0.68 L0.985,0.97 L0.74,0.995 L0.45,0.97 L0.18,0.99 L0.01,0.965 L0.02,0.58 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Header kecil di atas meja kriya */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 mb-4 md:mb-2">
        <h2 className="font-display text-lg sm:text-xl font-semibold text-[#26221e]">
          Mulai dari Sudut Studio Mana?
        </h2>
        <span className="font-hand text-lg text-[#8c5a60]">
          meja kerja pengrajin · ketuk benda untuk membuka
        </span>
      </div>

      {/* ===================== MOBILE (< md): SCROLL-SNAP TAG MENGGANTUNG ===================== */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center justify-between px-1 text-xs text-[#5c5349]">
          <span className="font-hand text-base text-[#5e735c]">
            geser kawat ke samping · tap tag untuk detail
          </span>
          <div className="flex items-center gap-2 tabular-nums">
            <span className="font-medium text-[#26221e]">
              0{activeMobileIdx + 1}/0{STUDIO_STATIONS.length}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {STUDIO_STATIONS.map((st, idx) => (
                <span
                  key={st.routeId}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeMobileIdx ? 'w-3.5 bg-[#c98b93]' : 'w-1.5 bg-[#cbbba7]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-2 px-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STUDIO_STATIONS.map((station, idx) => {
            const num = `0${idx + 1}`;
            const isExpanded = tappedMobileRoute === station.routeId;
            const tilt =
              idx === 0 ? '-rotate-1' : idx === 1 ? 'rotate-1' : idx === 2 ? '-rotate-[1.5deg]' : 'rotate-[1.5deg]';

            return (
              <div
                key={station.routeId}
                className="snap-start shrink-0 w-[76%] max-w-[275px] flex flex-col items-center"
              >
                {/* Kawat/benang melintang & kait gantungan tag */}
                <div aria-hidden="true" className="w-full flex flex-col items-center">
                  <div className="w-full h-[2px] bg-[#c98b93]/75" />
                  <span className="w-[1.5px] h-3 bg-[#5e735c]" />
                </div>

                <button
                  type="button"
                  onClick={() => handleStationClick(station, true)}
                  className={`group w-full min-h-[148px] text-left rounded-b-xl rounded-t-md border border-[#cbbba7] bg-[#fcf9f4] p-3.5 ${tilt} hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] motion-reduce:transform-none transition-transform duration-200 flex flex-col justify-between gap-2 cursor-pointer`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full border border-[#5c5349] bg-[#f4ece0] inline-block shrink-0" />
                      <WireKnotBadge num={num} />
                      <span className="text-[10px] text-[#5c5349] truncate">
                        {station.tagNumber}
                      </span>
                    </div>

                    <h3 className="font-display text-sm font-semibold text-[#26221e] leading-snug">
                      {station.title}
                    </h3>
                    <p className="font-hand text-base text-[#5e735c] leading-tight">
                      {station.handNote}
                    </p>

                    {isExpanded && (
                      <p className="text-[11px] text-[#5c5349] leading-relaxed pt-1 border-t border-dashed border-[#dfd5c7]">
                        {station.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <CraftUnderlineCta label={station.ctaLabel} />
                    <span className="text-[10px] text-[#8c5a60]">
                      {isExpanded ? 'Tap lagi buka' : 'Detail'}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===================== DESKTOP / LAPTOP: KOLASE MEJA KRIYA + JALUR KAWAT PINK ===================== */}
      <div className="hidden md:block relative pt-4 pb-6">
        {/* Garis kawat bulu pink meliuk yang menyambung 01 -> 02 -> 03 -> 04 */}
        <svg
          viewBox="0 0 1000 540"
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-6 w-full h-[520px] z-10 overflow-visible"
        >
          <path
            ref={pathRef}
            d="M 180 115 C 340 55, 490 190, 685 110 C 815 58, 860 220, 745 295 C 585 395, 390 270, 235 375 C 145 435, 360 485, 675 430"
            fill="none"
            stroke="#c98b93"
            strokeWidth="5.5"
            strokeLinecap="round"
            filter={`url(#${fuzzyWireFilterId})`}
            strokeDasharray={pathLength}
            strokeDashoffset={prefersReducedMotion ? 0 : dashOffset}
            className="transition-[stroke-dashoffset] duration-200 ease-out motion-reduce:transition-none"
          />
        </svg>

        <div className="relative z-20 grid grid-cols-12 gap-y-10 items-start">
          {/* 01. Rangkai Sendiri — Lembar kertas pola / buku sketsa + selotip */}
          <div className="col-span-7 pr-6 relative">
            <button
              type="button"
              onClick={() => handleStationClick(s01, false)}
              style={{ clipPath: `url(#${tornSketchClipId})` }}
              className="group relative w-[94%] text-left bg-[#fcf9f4] px-6 py-5 -rotate-2 hover:-translate-y-1.5 hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] motion-reduce:transition-none transition-all duration-200 cursor-pointer"
            >
              {/* Selotip kertas di sudut atas */}
              <span
                aria-hidden="true"
                className="block h-3.5 w-14 bg-[#dfb3b8]/65 border-x border-dashed border-[#c98b93]/60 -rotate-3 mb-2"
              />

              {/* Sketsa bunga kawat tipis di pojok kanan kertas pola */}
              <svg
                viewBox="0 0 84 84"
                aria-hidden="true"
                className="w-16 h-16 text-[#5e735c]/30 group-hover:text-[#5e735c]/60 group-hover:rotate-3 transition-all duration-200 motion-reduce:transition-none absolute top-4 right-5 pointer-events-none"
              >
                <path
                  d="M42 74 C40 54, 44 38, 42 26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="42" cy="24" r="9" fill="none" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="31" cy="29" r="7" fill="none" stroke="#c98b93" strokeWidth="1.3" />
                <circle cx="53" cy="29" r="7" fill="none" stroke="#c98b93" strokeWidth="1.3" />
              </svg>

              <div className="flex items-center gap-2 mb-1.5">
                <WireKnotBadge num="01" />
                <span className="text-[11px] text-[#5c5349]">{s01.tagNumber}</span>
              </div>

              <h3 className="font-display text-lg lg:text-xl font-semibold text-[#26221e] leading-snug pr-14">
                {s01.title}
              </h3>
              <p className="font-hand text-lg text-[#5e735c]">{s01.handNote}</p>

              <p className="max-h-0 opacity-0 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:max-h-24 group-focus-visible:opacity-100 overflow-hidden text-xs text-[#5c5349] leading-relaxed transition-all duration-300 motion-reduce:transition-none">
                {s01.description}
              </p>

              <div className="mt-2">
                <CraftUnderlineCta label={s01.ctaLabel} />
              </div>
            </button>
          </div>

          {/* 02. Katalog — Tag harga kerajinan dengan lubang & benang */}
          <div className="col-span-5 mt-8 -ml-6 flex flex-col items-center relative">
            {/* Benang gantung kecil */}
            <span aria-hidden="true" className="w-[1.5px] h-5 bg-[#8c5a60]/70" />

            <button
              type="button"
              onClick={() => handleStationClick(s02, false)}
              className="group relative w-[86%] text-left rounded-t-[28px] rounded-b-lg border border-[#c98b93]/60 bg-[#f4ece0] px-5 pt-3 pb-5 rotate-[2.5deg] hover:-translate-y-1.5 hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] motion-reduce:transition-none transition-all duration-200 cursor-pointer"
            >
              {/* Lubang tag */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full border border-[#8c5a60] bg-[#fcf9f4] inline-block"
                />
                <WireKnotBadge num="02" />
              </div>

              <span className="block text-[11px] text-[#5c5349] mb-1">
                {s02.tagNumber}
              </span>
              <h3 className="font-display text-base lg:text-lg font-semibold text-[#26221e] leading-snug">
                {s02.title}
              </h3>
              <p className="font-hand text-lg text-[#5e735c]">{s02.handNote}</p>

              <p className="max-h-0 opacity-0 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:max-h-24 group-focus-visible:opacity-100 overflow-hidden text-xs text-[#5c5349] leading-relaxed transition-all duration-300 motion-reduce:transition-none">
                {s02.description}
              </p>

              <div className="mt-2">
                <CraftUnderlineCta label={s02.ctaLabel} />
              </div>
            </button>
          </div>

          {/* 03. Konsultasi — Sticky note / secarik surat tulisan tangan */}
          <div className="col-span-5 col-start-2 -mt-4 relative">
            <button
              type="button"
              onClick={() => handleStationClick(s03, false)}
              className="group relative w-[92%] text-left bg-[#dfb3b8]/35 border-t-[6px] border-[#c98b93]/75 px-5 py-4 -rotate-[2.5deg] hover:-translate-y-1.5 hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] motion-reduce:transition-none transition-all duration-200 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <WireKnotBadge num="03" />
                <span className="text-[11px] text-[#5c5349]">{s03.tagNumber}</span>
              </div>

              <h3 className="font-display text-base lg:text-lg font-semibold text-[#26221e] leading-snug">
                {s03.title}
              </h3>
              <p className="font-hand text-lg text-[#5e735c]">{s03.handNote}</p>

              <p className="max-h-0 opacity-0 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:max-h-24 group-focus-visible:opacity-100 overflow-hidden text-xs text-[#5c5349] leading-relaxed transition-all duration-300 motion-reduce:transition-none">
                {s03.description}
              </p>

              <div className="mt-2">
                <CraftUnderlineCta label={s03.ctaLabel} />
              </div>
            </button>
          </div>

          {/* 04. Workshop — Tiket kelas dengan potongan tepi & lilitan kawat bulu */}
          <div className="col-span-6 col-start-7 mt-4 -ml-4 relative">
            <button
              type="button"
              onClick={() => handleStationClick(s04, false)}
              className="group relative w-[95%] text-left border border-dashed border-[#5e735c] bg-[#fcf9f4] px-6 py-5 rotate-[3deg] hover:-translate-y-1.5 hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c] motion-reduce:transition-none transition-all duration-200 cursor-pointer"
            >
              {/* Potongan setengah lingkaran di kiri & kanan tiket */}
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full border-r border-[#5e735c] bg-[#f7f1e7] absolute top-1/2 -left-2 -translate-y-1/2"
              />
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full border-l border-[#5e735c] bg-[#f7f1e7] absolute top-1/2 -right-2 -translate-y-1/2"
              />

              {/* Lilitan kawat bulu kecil di sudut kanan atas tiket */}
              <svg
                viewBox="0 0 44 44"
                aria-hidden="true"
                className="w-9 h-9 text-[#c98b93] group-hover:rotate-12 transition-transform duration-200 motion-reduce:transition-none absolute -top-3 -right-2 pointer-events-none"
              >
                <path
                  d="M10 30 C12 14, 30 10, 34 22 C37 31, 24 35, 20 26 C18 21, 25 18, 28 22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>

              <div className="flex items-center gap-2 mb-1.5">
                <WireKnotBadge num="04" />
                <span className="text-[11px] text-[#5c5349]">{s04.tagNumber}</span>
              </div>

              <h3 className="font-display text-lg font-semibold text-[#26221e] leading-snug">
                {s04.title}
              </h3>
              <p className="font-hand text-lg text-[#5e735c]">{s04.handNote}</p>

              <p className="max-h-0 opacity-0 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:max-h-24 group-focus-visible:opacity-100 overflow-hidden text-xs text-[#5c5349] leading-relaxed transition-all duration-300 motion-reduce:transition-none">
                {s04.description}
              </p>

              <div className="mt-2">
                <CraftUnderlineCta label={s04.ctaLabel} />
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};