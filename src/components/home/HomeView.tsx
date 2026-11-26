import React, { useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Clock,
  Flower2,
  MapPin,
  MessageSquare,
  ShoppingBag,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { AppRouteId } from '../../types/canvas.types';
import { Card } from '../ui/card';

const HERO_UNSPLASH_BG_URL =
  'https://images.unsplash.com/photo-1519378058457-4c29a0a2efac?auto=format&fit=crop&w=1400&q=80';

interface FeatureSummaryItem {
  routeId: AppRouteId;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaLabel: string;
}

const FEATURE_SUMMARY_ITEMS: FeatureSummaryItem[] = [
  {
    routeId: 'bloomcraft',
    icon: Flower2,
    title: 'Kanvas Rangkai Buket',
    description:
      'Susun pilihan bunga dan kertas wrapping secara interaktif lengkap dengan estimasi harga otomatis.',
    ctaLabel: 'Buka studio',
  },
  {
    routeId: 'katalog',
    icon: ShoppingBag,
    title: 'Katalog Buket Siap Pesan',
    description:
      'Temukan koleksi buket siap pesan untuk wisuda, anniversary, maupun ucapan selamat.',
    ctaLabel: 'Jelajahi katalog',
  },
  {
    routeId: 'chatbot',
    icon: MessageSquare,
    title: 'Asisten Florist AI',
    description:
      'Dapatkan saran kombinasi bunga sesuai acara dan anggaran Anda secara instan.',
    ctaLabel: 'Mulai konsultasi',
  },
  {
    routeId: 'workshop',
    icon: Calendar,
    title: 'Workshop Merangkai Bunga',
    description:
      'Ikuti kelas merangkai bunga segar bersama florist dengan alat dan bahan lengkap.',
    ctaLabel: 'Lihat jadwal',
  },
];

export const HomeView: React.FC = () => {
  const { setActiveRoute, storeSettings } = useCanvasContext();
  const [isHeroImgError, setIsHeroImgError] = useState(false);

  const studioAddress = storeSettings?.storeProfile.studioAddress?.trim();
  const operationalHours = storeSettings?.storeProfile.operationalHours?.trim();

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-transparent text-foreground px-4 py-4 sm:px-6 sm:py-6 pb-6 select-text">
      <div className="max-w-5xl mx-auto">
        {/* Greeting Hero Card: foto bunga Unsplash + lapisan solid plum-violet bg-[#361c3d]/60 + teks putih */}
        <Card className="relative overflow-hidden rounded-lg border border-border bg-[#361c3d] shadow-sm">
          {!isHeroImgError && (
            <img
              src={HERO_UNSPLASH_BG_URL}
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

          <div className="relative z-10 p-4 sm:p-6 lg:p-8">
            <h2 className="text-lg leading-snug sm:text-2xl lg:text-3xl font-semibold tracking-tight text-white">
              Rangkai buket bunga untuk setiap momen
            </h2>

            {/* Mobile Copywriting: 1 kalimat padat */}
            <p className="block sm:hidden text-xs leading-relaxed text-white/90 mt-1.5">
              Susun buket custom secara interaktif atau pesan koleksi pilihan
              dengan estimasi harga instan.
            </p>

            {/* Tablet & Desktop Copywriting: deskripsi utuh */}
            <p className="hidden sm:block text-sm lg:text-base leading-relaxed text-white/90 mt-2 max-w-2xl">
              Studio buket bunga digital untuk merancang rangkaian custom secara
              interaktif, memilih koleksi buket siap pesan, berkonsultasi dengan
              asisten AI, hingga mengikuti kelas merangkai bunga.
            </p>
          </div>
        </Card>

        {/* Ringkasan 4 Fitur Utama Interaktif (Grid shadcn/ui Card rounded-lg) */}
        <section
          aria-label="Ringkasan fitur utama"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 sm:mt-6"
        >
          {FEATURE_SUMMARY_ITEMS.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.routeId}
                role="button"
                tabIndex={0}
                onClick={() => setActiveRoute(feature.routeId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveRoute(feature.routeId);
                  }
                }}
                className="group cursor-pointer rounded-lg border border-border bg-card shadow-xs hover:shadow-sm hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 transition-all duration-200 p-4 sm:p-6 text-left flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-md border border-[#ec4899]/20 dark:border-[#f472b6]/25 bg-gradient-to-br from-[#ec4899]/15 to-[#7c3aed]/15 dark:from-[#f472b6]/20 dark:to-[#9b6bff]/20 flex items-center justify-center text-[#ec4899] dark:text-[#f472b6] mb-2">
                    <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                    {feature.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2 sm:line-clamp-none">
                    {feature.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-foreground group-hover:text-[#ec4899] dark:group-hover:text-[#f472b6] transition-colors">
                  <span>{feature.ctaLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Card>
            );
          })}
        </section>

        {/* Informasi Studio Ringkas (Opsional dari GET /settings) */}
        {(studioAddress || operationalHours) && (
          <section
            aria-label="Informasi studio"
            className="mt-4 sm:mt-6 rounded-lg border border-border bg-card/80 shadow-2xs p-4 text-xs sm:text-sm text-muted-foreground space-y-1.5"
          >
            {studioAddress && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <span>{studioAddress}</span>
              </div>
            )}
            {operationalHours && (
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <span>{operationalHours}</span>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
