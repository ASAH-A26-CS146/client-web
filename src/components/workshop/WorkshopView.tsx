import React, { useState } from 'react';
import { Calendar, Flower2, MapPin, RotateCcw } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { WorkshopSession } from '../../types/canvas.types';
import { formatRupiah } from '../../utils/formatters';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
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
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-transparent text-foreground px-4 py-4 sm:px-6 sm:py-6 pb-6 select-text">
      <div className="max-w-5xl mx-auto">
        {/* Workshop Hero Banner Card: foto Unsplash berbeda + lapisan solid plum-violet bg-[#361c3d]/60 + teks putih */}
        <Card className="relative overflow-hidden rounded-lg border border-border bg-[#361c3d] shadow-sm mb-4 sm:mb-6">
          {!isHeroImgError && (
            <img
              src={WORKSHOP_HERO_UNSPLASH_URL}
              alt=""
              aria-hidden="true"
              onError={() => setIsHeroImgError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#361c3d]/60"
          />

          <div className="relative z-10 p-4 sm:p-6">
            <h2 className="text-lg leading-snug sm:text-2xl font-semibold tracking-tight text-white">
              Workshop Merangkai Bunga
            </h2>

            {/* Mobile Copywriting */}
            <p className="block sm:hidden text-xs leading-relaxed text-white/90 mt-1.5">
              Belajar merangkai bunga segar bersama florist kami. Alat dan bahan
              sudah disediakan.
            </p>

            {/* Tablet & Desktop Copywriting */}
            <p className="hidden sm:block text-sm sm:text-base leading-relaxed text-white/90 mt-2 max-w-2xl">
              Belajar langsung teknik merangkai bunga segar bersama florist kami
              dalam sesi kelas interaktif. Seluruh alat, bunga segar, dan kertas
              wrapping sudah disediakan untuk dibawa pulang.
            </p>
          </div>
        </Card>

        {/* 1. shadcn Skeleton Cards */}
        {isWorkshopsLoading ? (
          <div
            aria-busy="true"
            aria-label="Memuat jadwal workshop"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card
                key={idx}
                className="rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="p-4 sm:p-6 space-y-3">
                  <Skeleton className="h-5 w-2/3 rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-4/5 rounded-md" />
                  <div className="pt-2 space-y-2">
                    <Skeleton className="h-3.5 w-3/5 rounded-md" />
                    <Skeleton className="h-3.5 w-1/2 rounded-md" />
                  </div>
                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <Skeleton className="h-5 w-24 rounded-md" />
                    <Skeleton className="h-10 w-32 rounded-md" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : workshopsError ? (
          <Card className="bg-destructive/10 rounded-lg border-destructive/30 p-6 text-center my-6 max-w-md mx-auto">
            <p className="text-sm text-foreground leading-relaxed">
              {workshopsError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={reloadWorkshops}
              className="mt-4 rounded-md"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Coba lagi</span>
            </Button>
          </Card>
        ) : workshops.length === 0 ? (
          <Card className="rounded-lg p-10 text-center my-6">
            <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <h3 className="text-sm font-medium text-foreground">
              Belum ada jadwal workshop aktif saat ini
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Jadwal kelas merangkai bunga terbaru akan segera diperbarui.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {workshops.map((session) => {
              const showFallbackBanner =
                !session.bannerImageUrl || Boolean(failedBannerIds[session.id]);

              return (
                <Card
                  key={session.id}
                  className="rounded-lg border border-border bg-card shadow-xs hover:shadow-sm hover:border-primary/35 transition-all duration-200 overflow-hidden flex flex-col justify-between"
                >
                  <div className="aspect-[16/9] w-full bg-muted overflow-hidden shrink-0">
                    {!showFallbackBanner ? (
                      <img
                        src={session.bannerImageUrl}
                        alt={session.title}
                        loading="lazy"
                        onError={() => handleBannerError(session.id)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
                        <Flower2 className="w-8 h-8" />
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-foreground leading-snug">
                        {session.title}
                      </h3>

                      <p className="text-sm text-muted-foreground leading-relaxed mt-1.5">
                        {session.description}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 shrink-0" />
                          <span>
                            {session.dateLabel}, {session.timeLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 shrink-0" />
                          <span>{session.location}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border flex items-center justify-between gap-3">
                      <span className="text-base font-semibold tabular-nums text-foreground">
                        {formatRupiah(session.price)}
                      </span>

                      <Button
                        type="button"
                        onClick={() => setSelectedSession(session)}
                        className="h-10 px-4 rounded-md text-sm shrink-0"
                      >
                        Daftar Workshop
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Adaptive Registration Modal */}
      <WorkshopRegisterModal
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </div>
  );
};
