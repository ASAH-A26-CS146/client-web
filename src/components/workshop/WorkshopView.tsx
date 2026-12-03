import React, { useState } from 'react';
import { Calendar, Flower2, MapPin, RotateCcw } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { WorkshopSession } from '../../types/canvas.types';
import { formatRupiah } from '../../utils/formatters';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { WorkshopRegisterModal } from './WorkshopRegisterModal';

const WORKSHOP_HERO_UNSPLASH_URL =
  'https://images.unsplash.com/photo-1507290439931-a861b5a38200?auto=format&fit=crop&w=1400&q=80';

export const WorkshopView: React.FC = () => {
  const {
    workshops,
    isWorkshopsLoading,
    workshopsError,
    reloadWorkshops,
  } = useCanvasContext();

  const [selectedSession, setSelectedSession] =
    useState<WorkshopSession | null>(null);
  const [isHeroImgError, setIsHeroImgError] = useState(false);
  const [failedBannerIds, setFailedBannerIds] = useState<Record<string, boolean>>({});

  const handleBannerError = (sessionId: string) => {
    setFailedBannerIds((prev) => ({ ...prev, [sessionId]: true }));
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-transparent text-[#26221e] px-4 py-4 sm:px-6 sm:py-6 pb-8 select-text">
      <div className="max-w-5xl mx-auto">
        {/* Lembaran Header Workshop Bergaya Kertas Kriya Hangat */}
        <section className="relative -rotate-[0.35deg] rounded-[18px] border border-[#cbbba7] bg-[#fcf9f4] shadow-[0_6px_18px_rgba(94,115,92,0.09),3px_4px_0px_#dfd4c3] overflow-hidden mb-5 sm:mb-7">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1.5 left-8 h-3.5 w-12 -rotate-3 border border-dashed border-[#c98b93] bg-[#dfb3b8]/45 z-20"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5e735c]" />
                <span className="font-hand text-lg text-[#5e735c]">
                  kelas merangkai kembang berseri
                </span>
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#26221e]">
                Workshop Merangkai Bunga
              </h1>

              <p className="block sm:hidden text-xs leading-relaxed text-[#5c5349] mt-1.5">
                Belajar merangkai bunga kawat bulu &amp; pita bersama studio. Alat dan bahan sudah disediakan.
              </p>

              <p className="hidden sm:block text-sm leading-relaxed text-[#5c5349] mt-2 max-w-xl">
                Belajar langsung teknik melilit kawat, membentuk kelopak, dan menyusun buket dalam sesi kelas yang santai. Seluruh bahan baku dan kertas wrapping sudah disiapkan di meja kerja.
              </p>
            </div>

            <div className="md:col-span-5 h-40 md:h-full min-h-[160px] p-3 md:p-4">
              <div className="h-full w-full rounded-[14px] border border-dashed border-[#cbbba7] bg-[#f3eadc] overflow-hidden">
                {!isHeroImgError ? (
                  <img
                    src={WORKSHOP_HERO_UNSPLASH_URL}
                    alt="Suasana meja workshop merangkai bunga"
                    loading="lazy"
                    onError={() => setIsHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#5e735c]">
                    <Flower2 className="w-8 h-8" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Skeleton Saat Memuat Jadwal */}
        {isWorkshopsLoading ? (
          <div
            aria-busy="true"
            aria-label="Memuat jadwal workshop"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[16px] border border-[#cbbba7] bg-[#fcf9f4] overflow-hidden flex flex-col justify-between"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-none bg-[#ede3d5]" />
                <div className="p-4 sm:p-6 space-y-3">
                  <Skeleton className="h-5 w-2/3 rounded-full bg-[#ede3d5]" />
                  <Skeleton className="h-4 w-full rounded-full bg-[#ede3d5]" />
                  <Skeleton className="h-4 w-4/5 rounded-full bg-[#ede3d5]" />
                  <div className="pt-2 space-y-2">
                    <Skeleton className="h-3.5 w-3/5 rounded-full bg-[#ede3d5]" />
                    <Skeleton className="h-3.5 w-1/2 rounded-full bg-[#ede3d5]" />
                  </div>
                  <div className="pt-3 border-t border-dashed border-[#dfd5c7] flex items-center justify-between">
                    <Skeleton className="h-5 w-24 rounded-full bg-[#ede3d5]" />
                    <Skeleton className="h-10 w-32 rounded-full bg-[#ede3d5]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : workshopsError ? (
          <div className="bg-[#fcf9f4] rounded-[16px] border border-[#c98b93] shadow-[2px_3px_0px_#dfd4c3] p-6 text-center my-6 max-w-md mx-auto">
            <p className="text-sm text-[#26221e] leading-relaxed">
              {workshopsError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={reloadWorkshops}
              className="mt-4 rounded-full border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8c5a60] shrink-0" />
              <span>Coba lagi</span>
            </Button>
          </div>
        ) : workshops.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[#cbbba7] bg-[#fcf9f4] p-10 text-center my-6">
            <Calendar className="w-8 h-8 text-[#5e735c] mx-auto mb-2" />
            <h2 className="font-display text-sm font-semibold text-[#26221e]">
              Belum ada jadwal workshop aktif saat ini
            </h2>
            <p className="font-hand text-base text-[#5c5349] mt-1">
              jadwal kelas berikutnya sedang disiapkan di studio
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
            {workshops.map((session, idx) => {
              const showFallbackBanner =
                !session.bannerImageUrl || Boolean(failedBannerIds[session.id]);
              const cardTilt =
                idx % 2 === 0 ? '-rotate-[0.35deg]' : 'rotate-[0.35deg]';

              return (
                <article
                  key={session.id}
                  className={`${cardTilt} rounded-[16px] border border-[#cbbba7] hover:border-[#c98b93] bg-[#fcf9f4] shadow-[0_5px_14px_rgba(94,115,92,0.08),2px_3px_0px_#e2d6c5] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col justify-between`}
                >
                  <div>
                    <div className="aspect-[16/9] w-full bg-[#f3eadc] border-b border-dashed border-[#dfd5c7] overflow-hidden shrink-0">
                      {!showFallbackBanner ? (
                        <img
                          src={session.bannerImageUrl}
                          alt={session.title}
                          loading="lazy"
                          onError={() => handleBannerError(session.id)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#f3eadc] text-[#5e735c]">
                          <Flower2 className="w-8 h-8" />
                        </div>
                      )}
                    </div>

                    <div className="p-4 sm:p-6">
                      <h2 className="font-display text-base sm:text-lg font-semibold text-[#26221e] leading-snug">
                        {session.title}
                      </h2>

                      <p className="text-xs sm:text-sm text-[#5c5349] leading-relaxed mt-1.5">
                        {session.description}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs sm:text-sm text-[#5c5349]">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#5e735c] shrink-0" />
                          <span>
                            {session.dateLabel}, {session.timeLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#8c5a60] shrink-0" />
                          <span>{session.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mx-4 sm:mx-6 mb-4 sm:mb-6 pt-3.5 border-t border-dashed border-[#dfd5c7] flex items-center justify-between gap-3">
                    <span className="rounded-full border border-dashed border-[#c98b93] bg-[#dfb3b8]/30 px-3 py-1 font-display text-sm sm:text-base font-semibold tabular-nums text-[#26221e]">
                      {formatRupiah(session.price)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedSession(session)}
                      className="h-10 px-4 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] shadow-[1px_2px_0px_#c98b93] text-xs sm:text-sm font-medium shrink-0 transition-all cursor-pointer"
                    >
                      Daftar Workshop
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Pendaftaran Workshop */}
      <WorkshopRegisterModal
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </div>
  );
};