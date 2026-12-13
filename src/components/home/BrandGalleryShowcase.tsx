import React, { useEffect, useId, useRef, useState } from 'react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { AppRouteId } from '../../types/canvas.types';

interface GalleryDummyItem {
  id: string;
  tag: string;
  title: string;
  caption: string;
  /** Ganti ke path foto asli di folder public/, misal: '/galeri-buket-1.jpg' */
  imageSrc?: string;
  dummyAccent: 'blush' | 'sage' | 'sand';
  targetRoute: AppRouteId;
}

const BRAND_LOGO_SRC = '/logo-berseri.webp';

const GALLERY_ITEMS: GalleryDummyItem[] = [
  {
    id: 'koleksi-buket',
    tag: 'Koleksi Buket',
    title: 'Koleksi..',
    caption: 'Rangkaian bunga dengan warna lembut dan balutan kertas kriya yang rapi, pas untuk wisuda dan hadiah.',
    imageSrc: '/freshflowers.webp',
    dummyAccent: 'blush',
    targetRoute: 'katalog',
  },
  {
    id: 'detail-bunga',
    tag: 'Detail Bunga',
    title: 'Bunga..',
    caption: 'Bunga dari kawat bulu dalam berbagai jenis dan warna, bisa dipilih satu per satu atau dirangkai jadi buket.',
    imageSrc: '/lily-pipecleaner.webp',
    dummyAccent: 'sage',
    targetRoute: 'bloomcraft',
  },
  {
    id: 'momen-workshop',
    tag: 'Momen Workshop',
    title: 'Studio..',
    caption: 'Suasana kelas merangkai bersama teman-teman sambil berkreasi langsung.',
    imageSrc: '/workshop.webp',
    dummyAccent: 'sand',
    targetRoute: 'workshop',
  },
];

const BerseriStamp: React.FC<{ imageSrc?: string }> = ({ imageSrc }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      aria-label="Stempel Kembang Berseri"
      className="w-14 h-14 sm:w-20 sm:h-20 rounded-full border border-[#c98b93]/65 bg-[#e6c8c3]/90 flex items-center justify-center overflow-hidden select-none shadow-[0_6px_16px_rgba(38,34,30,0.08)]"
    >
      {imageSrc && !imgError ? (
        <img
          src={imageSrc}
          alt="Logo Kembang Berseri"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="text-center leading-none">
          <span className="block font-serif italic text-sm sm:text-lg text-[#5a2b2d]">
            B
          </span>
          <span className="block text-[7px] sm:text-[9px] font-semibold tracking-[0.18em] text-[#5a2b2d] uppercase mt-0.5">
            BERSERI
          </span>
        </div>
      )}
    </div>
  );
};

const EditorialUnderlineLink: React.FC<{
  label: string;
  onClick: () => void;
}> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group/link relative inline-block py-0.5 text-xs sm:text-sm font-medium text-[#26221e] hover:text-[#5e735c] transition-colors cursor-pointer"
  >
    <span>{label}</span>
    <span
      aria-hidden="true"
      className="block h-[1px] w-full max-w-0 bg-[#5e735c] transition-all duration-300 ease-out group-hover/link:max-w-full"
    />
  </button>
);

const WashiTapeStrip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none block h-3.5 w-12 sm:h-4 sm:w-16 bg-[#dfb3b8]/55 border-x border-dashed border-[#c98b93]/45 ${className}`}
  />
);

interface CollagePhotoProps {
  item: GalleryDummyItem;
  handNote: string;
  variant: 'fade' | 'arch' | 'torn';
  tornClipId: string;
  aspectClass: string;
}

const CollagePhoto: React.FC<CollagePhotoProps> = ({
  item,
  handNote,
  variant,
  tornClipId,
  aspectClass,
}) => {
  const [imgError, setImgError] = useState(false);

  const fallbackTone =
    item.dummyAccent === 'blush'
      ? 'from-[#dfb3b8]/45 via-[#f7f1e7]/75 to-[#fcf9f4]/40'
      : item.dummyAccent === 'sage'
        ? 'from-[#5e735c]/25 via-[#f7f1e7]/75 to-[#fcf9f4]/40'
        : 'from-[#dfd5c7]/75 via-[#f7f1e7]/80 to-[#fcf9f4]/45';

  const tintOverlay =
    item.dummyAccent === 'blush'
      ? 'bg-[#dfb3b8]/20 mix-blend-multiply'
      : item.dummyAccent === 'sage'
        ? 'bg-[#5e735c]/12 mix-blend-multiply'
        : 'bg-[#f7f1e7]/35 mix-blend-multiply';

  const edgeStyle: React.CSSProperties =
    variant === 'fade'
      ? {
          WebkitMaskImage:
            'linear-gradient(to bottom, #000 62%, rgba(0,0,0,0.45) 86%, transparent 100%), linear-gradient(to right, #000 76%, transparent 100%)',
          WebkitMaskComposite: 'source-in',
          maskImage:
            'linear-gradient(to bottom, #000 62%, rgba(0,0,0,0.45) 86%, transparent 100%), linear-gradient(to right, #000 76%, transparent 100%)',
          maskComposite: 'intersect',
        }
      : variant === 'arch'
        ? {
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 68%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, #000 68%, transparent 100%)',
          }
        : {
            clipPath: `url(#${tornClipId})`,
          };

  return (
    <div
      className={`relative w-full ${aspectClass} ${
        variant === 'arch' ? 'rounded-t-full' : ''
      } overflow-hidden bg-gradient-to-br ${fallbackTone}`}
      style={edgeStyle}
    >
      {item.imageSrc && !imgError ? (
        <img
          src={item.imageSrc}
          alt={item.caption}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover contrast-[0.97] sepia-[0.08] transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <div className="w-full h-full p-3 sm:p-5 flex items-end justify-start">
          <span className="font-hand text-base sm:text-xl text-[#5c5349] leading-snug">
            {handNote}
          </span>
        </div>
      )}

      {/* Tint hangat tipis agar menyatu dengan palet kertas kriya */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${tintOverlay}`}
      />
    </div>
  );
};

export const BrandGalleryShowcase: React.FC = () => {
  const { setActiveRoute } = useCanvasContext();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const uid = useId().replace(/:/g, '');
  const tornClipId = `torn-paper-clip-${uid}`;
  const grainFilterId = `kriya-grain-${uid}`;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsRevealed(true);
      return;
    }

    const node = rootRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const revealClass = isRevealed
    ? 'opacity-100 translate-y-0'
    : 'opacity-0 translate-y-4 motion-reduce:opacity-100 motion-reduce:translate-y-0';

  const heroItem = GALLERY_ITEMS[0];
  const flowerItem = GALLERY_ITEMS[1];
  const studioItem = GALLERY_ITEMS[2];

  return (
    <section
      ref={rootRef}
      aria-label="Cerita dan galeri Kembang Berseri"
      className="relative w-full max-w-5xl mx-auto py-6 sm:py-12 px-1 sm:px-2 overflow-x-clip text-[#26221e]"
    >
      {/* Definisi SVG untuk tepi kertas sobek & butiran kertas halus */}
      <svg width="0" height="0" className="sr-only" aria-hidden="true">
        <defs>
          <clipPath id={tornClipId} clipPathUnits="objectBoundingBox">
            <path d="M0.02,0.03 L0.26,0.01 L0.52,0.04 L0.78,0.015 L0.98,0.04 L0.99,0.28 L0.97,0.56 L0.99,0.82 L0.97,0.97 L0.72,0.99 L0.46,0.965 L0.22,0.99 L0.02,0.965 L0.01,0.68 L0.025,0.38 Z" />
          </clipPath>

          <filter id={grainFilterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
        </defs>
      </svg>

      {/* Butiran kertas halus menyatukan foto dan latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-[0.045]"
        style={{ filter: `url(#${grainFilterId})` }}
      />

      {/* Ilustrasi line-art bunga tipis di latar belakang */}
      <svg
        viewBox="0 0 240 360"
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute -right-4 top-24 w-48 lg:w-56 h-auto text-[#5e735c] opacity-[0.15] z-0"
      >
        <path
          d="M126 346 C114 260, 136 175, 108 86"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M122 238 C86 226, 58 202, 48 172 C78 180, 106 202, 122 238 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <path
          d="M124 176 C158 160, 182 132, 190 102 C160 112, 138 138, 124 176 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <circle cx="106" cy="76" r="26" fill="none" stroke="#c98b93" strokeWidth="1.15" />
        <circle cx="106" cy="76" r="9" fill="none" stroke="currentColor" strokeWidth="1.05" />
      </svg>

      {/* ===================== MOBILE: KOLASE 2 KOLOM BERTINGKAT ===================== */}
      <div className="relative z-10 md:hidden space-y-6">
        <p
          className={`font-display text-base leading-relaxed text-[#26221e] transition-all duration-700 ease-out ${revealClass}`}
        >
          Di Kembang Berseri, setiap tangkai bunga kawat dililit pelan dengan tangan
          untuk merangkai kenangan yang{' '}
          <span className="bg-[#dfb3b8]/45 px-1 py-0.5">tetap mekar</span>{' '}
          tanpa terikat musim, lalu bisa kamu susun gayanya di studio.
        </p>

        <div className="grid grid-cols-2 gap-3 items-start">
          {/* Kolom kiri HP: Foto utama memudar + judul menyelip */}
          <article
            className={`group relative transition-all duration-700 ease-out delay-75 ${revealClass}`}
          >
            <WashiTapeStrip className="-rotate-3 -mb-1.5 ml-2 relative z-20" />
            <CollagePhoto
              item={heroItem}
              variant="fade"
              tornClipId={tornClipId}
              aspectClass="aspect-[4/5]"
              handNote="buket pilihan studio"
            />
            <div className="relative z-20 -mt-4 pr-1 space-y-1">
              <h2 className="font-display text-2xl text-[#26221e] leading-none">
                {heroItem.title}
              </h2>
              <p className="text-[11px] text-[#5c5349] leading-snug">
                {heroItem.caption}
              </p>
              <EditorialUnderlineLink
                label="Jelajahi bagian ini"
                onClick={() => setActiveRoute(heroItem.targetRoute)}
              />
            </div>
          </article>

          {/* Kolom kanan HP: Bergeser turun + stempel + foto arch */}
          <div className="pt-7 space-y-6">
            <article
              className={`group relative transition-all duration-700 ease-out delay-150 ${revealClass}`}
            >
              <div className="flex items-end justify-between gap-1 mb-1">
                <span className="font-hand text-base text-[#5e735c] -rotate-2">
                  detail lilitan
                </span>
                <div className="-mb-4 mr-0.5 relative z-20 rotate-6">
                  <BerseriStamp imageSrc={BRAND_LOGO_SRC} />
                </div>
              </div>
              <CollagePhoto
                item={flowerItem}
                variant="arch"
                tornClipId={tornClipId}
                aspectClass="aspect-square"
                handNote="kelopak buatan tangan"
              />
              <div className="relative z-20 -mt-3 pl-1 space-y-1">
                <h2 className="font-display text-2xl text-[#26221e] leading-none">
                  {flowerItem.title}
                </h2>
                <p className="text-[11px] text-[#5c5349] leading-snug">
                  {flowerItem.caption}
                </p>
                <EditorialUnderlineLink
                  label="Jelajahi bagian ini"
                  onClick={() => setActiveRoute(flowerItem.targetRoute)}
                />
              </div>
            </article>
          </div>
        </div>

        {/* Item ketiga HP: Tepi sobek bergeser ke kanan menimpa area bawah */}
        <article
          className={`group relative w-[86%] ml-auto -mt-2 transition-all duration-700 ease-out delay-200 ${revealClass}`}
        >
          <span className="block font-hand text-base text-[#5c5349] mb-1 text-right">
            cerita di balik meja rangkai
          </span>
          <CollagePhoto
            item={studioItem}
            variant="torn"
            tornClipId={tornClipId}
            aspectClass="aspect-[5/4]"
            handNote="momen kelas workshop"
          />
          <div className="relative z-20 mt-1.5 space-y-1">
            <h2 className="font-display text-2xl text-[#26221e] leading-none">
              {studioItem.title}
            </h2>
            <p className="text-[11px] text-[#5c5349] leading-snug">
              {studioItem.caption}
            </p>
            <EditorialUnderlineLink
              label="Jelajahi bagian ini"
              onClick={() => setActiveRoute(studioItem.targetRoute)}
            />
          </div>
        </article>
      </div>

      {/* ===================== DESKTOP / LAPTOP: KOLASE SALING TUMPANG TINDIH ===================== */}
      <div
        className={`relative z-10 hidden md:grid md:grid-cols-12 md:grid-rows-[auto_auto_auto] gap-x-4 items-start transition-all duration-700 ease-out ${revealClass}`}
      >
        {/* 1. Foto Utama Besar (fade halus di bawah & kanan) */}
        <article className="group col-span-8 row-start-1 col-start-1 relative z-10">
          <div className="flex items-center justify-between pr-12 mb-1.5">
            <span className="font-hand text-xl text-[#5e735c] -rotate-2">
              buket pilihan yang dirangkai pertangkai
            </span>
            <WashiTapeStrip className="rotate-2" />
          </div>

          <div className="relative">
            <CollagePhoto
              item={heroItem}
              variant="fade"
              tornClipId={tornClipId}
              aspectClass="aspect-[16/10]"
              handNote="potret buket — siap dipajang di sini"
            />

            {/* Panah coretan kecil mengarah ke sudut */}
            <svg
              viewBox="0 0 52 28"
              aria-hidden="true"
              className="hidden lg:block w-11 h-6 text-[#c98b93] absolute -bottom-2 right-16 z-20"
            >
              <path
                d="M4 6 C20 5, 34 11, 45 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M37 22 L46 22.5 L44.5 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="relative z-20 -mt-10 pl-3 max-w-sm space-y-1.5">
            <h2 className="font-display text-4xl text-[#26221e] tracking-tight leading-none">
              {heroItem.title}
            </h2>
            <p className="text-sm text-[#5c5349] leading-relaxed">
              {heroItem.caption}
            </p>
            <div className="pt-0.5">
              <EditorialUnderlineLink
                label="Jelajahi bagian ini"
                onClick={() => setActiveRoute(heroItem.targetRoute)}
              />
            </div>
          </div>
        </article>

        {/* 2. Foto Sedang Bentuk Arch (menimpa sisi kanan foto utama) */}
        <article className="group col-span-5 row-start-1 col-start-8 -ml-8 mt-24 relative z-20">
          <div className="flex items-center justify-end gap-2 mb-1.5 pr-2">
            <span className="font-hand text-lg text-[#5c5349] rotate-1">
              kelopak &amp; tangkai
            </span>
            <div className="-mb-5 z-30 rotate-6">
              <BerseriStamp imageSrc={BRAND_LOGO_SRC} />
            </div>
          </div>

          <CollagePhoto
            item={flowerItem}
            variant="arch"
            tornClipId={tornClipId}
            aspectClass="aspect-[4/4]"
            handNote="detail kelopak & lilitan kawat"
          />

          <div className="relative z-30 -mt-7 pl-4 space-y-1.5 max-w-xs">
            <h2 className="font-display text-3xl text-[#26221e] tracking-tight leading-none">
              {flowerItem.title}
            </h2>
            <p className="text-xs lg:text-sm text-[#5c5349] leading-relaxed">
              {flowerItem.caption}
            </p>
            <div className="pt-0.5">
              <EditorialUnderlineLink
                label="Jelajahi bagian ini"
                onClick={() => setActiveRoute(flowerItem.targetRoute)}
              />
            </div>
          </div>
        </article>

        {/* 3. Celah Bawah Kiri: Pengantar Brand & Catatan Tangan (menghindari ruang kosong janggal) */}
        <div className="col-span-6 row-start-2 col-start-1 mt-6 pr-4 space-y-3 relative z-10">
          <p className="font-display text-lg lg:text-xl text-[#26221e] leading-relaxed">
            Di Kembang Berseri, setiap tangkai bunga kawat dililit pelan dengan tangan
            untuk merangkai kenangan yang{' '}
            <span className="bg-[#dfb3b8]/45 px-1.5 py-0.5">tetap indah</span>{' '}
            tanpa terikat musim, kamu bisa susun gayanya lewat ruang rangkai
            studio.
          </p>
          <p className="font-hand text-xl text-[#5e735c] -rotate-1">
            ~ dari seutas kawat menjadi cerita yang tinggal
          </p>
        </div>

        {/* 4. Foto Kecil Tepi Sobek Kertas (mengisi sisi kanan bawah & menembus celah) */}
        <article className="group col-span-5 row-start-2 col-start-7 mt-10 ml-6 relative z-20">
          <WashiTapeStrip className="-rotate-2 -mb-2 ml-6 relative z-30" />
          <CollagePhoto
            item={studioItem}
            variant="torn"
            tornClipId={tornClipId}
            aspectClass="aspect-[16/11]"
            handNote="momen kelas & suasana studio"
          />

          <div className="relative z-30 -mt-5 ml-3 space-y-1 max-w-xs">
            <h2 className="font-display text-3xl text-[#26221e] tracking-tight leading-none">
              {studioItem.title}
            </h2>
            <p className="text-xs lg:text-sm text-[#5c5349] leading-relaxed">
              {studioItem.caption}
            </p>
            <div className="pt-0.5">
              <EditorialUnderlineLink
                label="Jelajahi bagian ini"
                onClick={() => setActiveRoute(studioItem.targetRoute)}
              />
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};