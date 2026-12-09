import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Eye,
  Flower2,
  MessageSquare,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { KatalogProduct } from '../../types/canvas.types';
import { formatRupiah } from '../../utils/formatters';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Skeleton } from '../ui/skeleton';

const POLAROID_TILTS = [
  '-rotate-1',
  'rotate-1',
  '-rotate-[1.5deg]',
  'rotate-[1.5deg]',
  '-rotate-[0.6deg]',
  'rotate-[0.8deg]',
];

const HAND_NOTES = [
  'lilitan kelopak ekstra lembut',
  'pas buat kejutan manis',
  'tangkai kawat sage pilihan',
  'awet, tidak pernah layu',
  'favorit anak kampus',
  'bisa request pita senada',
];

const CraftWirePlaceholder: React.FC<{ label?: string }> = ({ label }) => (
  <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#f3eadc] text-[#5e735c] p-2">
    <svg
      viewBox="0 0 120 120"
      className="w-14 h-14 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M60 54 C58 76, 62 94, 60 112"
        stroke="#5e735c"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M59 84 C42 75, 32 80, 28 89 C40 92, 50 90, 59 84 Z"
        fill="#a3b7a0"
        stroke="#3f523e"
        strokeWidth="2"
      />
      <ellipse
        cx="46"
        cy="48"
        rx="14"
        ry="10"
        transform="rotate(-15 46 48)"
        fill="#e8c3c7"
        stroke="#c98b93"
        strokeWidth="2.5"
      />
      <ellipse
        cx="74"
        cy="48"
        rx="14"
        ry="10"
        transform="rotate(15 74 48)"
        fill="#dfb3b8"
        stroke="#c98b93"
        strokeWidth="2.5"
      />
      <ellipse
        cx="60"
        cy="38"
        rx="16"
        ry="12"
        fill="#f3d9dc"
        stroke="#c98b93"
        strokeWidth="2.5"
      />
      <circle cx="60" cy="48" r="7" fill="#d598a0" stroke="#b6747d" strokeWidth="2" />
    </svg>
    <span className="font-hand text-xs text-[#5c5349] text-center leading-tight mt-0.5">
      {label || 'foto kawat kriya'}
    </span>
  </div>
);

export const KatalogView: React.FC = () => {
  const {
    catalogProducts,
    isCatalogLoading,
    catalogError,
    reloadCatalog,
    setActiveRoute,
    setSelectedKatalogProduct,
    openCanvasBuilderFromProduct,
  } = useCanvasContext();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  // Bangun daftar filter kategori secara dinamis dari respons GET /api/v1/catalog (tanpa hardcode)
  const categoryTabs = useMemo(() => {
    const seen = new Map<string, string>();
    for (const prod of catalogProducts) {
      const cat = prod.category?.trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.set(cat.toLowerCase(), cat);
      }
    }
    return ['Semua', ...Array.from(seen.values())];
  }, [catalogProducts]);

  const handleImageError = (productId: string) => {
    setFailedImageIds((prev) => ({ ...prev, [productId]: true }));
  };

  const filteredProducts = useMemo(() => {
    return catalogProducts.filter((prod: KatalogProduct) => {
      const target = selectedCategory.toLowerCase();
      const matchesCategory =
        selectedCategory === 'Semua' ||
        prod.category?.toLowerCase() === target ||
        prod.occasion?.some((o) => o.toLowerCase().includes(target)) ||
        prod.tags?.some((t) => t.toLowerCase().includes(target));

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.shortDescription?.toLowerCase().includes(q) ||
        prod.category?.toLowerCase().includes(q) ||
        prod.flowersIncluded?.some((f) => f.name.toLowerCase().includes(q))
      );
    });
  }, [catalogProducts, searchQuery, selectedCategory]);

  const splitIndex = Math.min(5, filteredProducts.length);
  const firstBatch = filteredProducts.slice(0, splitIndex);
  const remainingBatch = filteredProducts.slice(splitIndex);

  const renderLookbookCard = (product: KatalogProduct, index: number) => {
    const finalPrice = product.discountPrice ?? product.price;
    const hasDiscount =
      product.discountPrice !== null && product.discountPrice < product.price;
    const isSpotlight = index === 0 || index === 5;
    const tiltClass = POLAROID_TILTS[index % POLAROID_TILTS.length];
    const handNote = HAND_NOTES[index % HAND_NOTES.length];
    const tagCode = `No. ${String(index + 1).padStart(2, '0')}`;

    return (
      <article
        key={product.id}
        onClick={() => setSelectedKatalogProduct(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedKatalogProduct(product);
          }
        }}
        className={`group relative rounded-xl border ${
          isSpotlight
            ? 'border-[#c98b93] bg-[#fffdfb]'
            : 'border-[#dfd5c7] bg-[#fcf9f4]'
        } p-2 shadow-[0_4px_12px_-8px_rgba(38,34,30,0.16)] hover:border-[#c98b93] hover:rotate-0 hover:shadow-[0_8px_16px_-8px_rgba(38,34,30,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5e735c]/40 transition-all duration-200 flex flex-col cursor-pointer ${tiltClass}`}
      >
        {/* Selotip kertas kecil di bagian atas */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 -rotate-2 h-3 w-10 rounded-[2px] border border-[#e2d2b5]/80 bg-[#f3e5c8]/90 z-10"
        />

        {/* Foto polaroid ringkas */}
        <div className="relative aspect-square w-full rounded-lg bg-[#f3eadc] border border-[#e6dccd] overflow-hidden">
          {product.imageUrl && !failedImageIds[product.id] ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              onError={() => handleImageError(product.id)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <CraftWirePlaceholder label={product.category || 'kriya'} />
          )}

          <span className="absolute top-1.5 left-1.5 rounded bg-[#fcf9f4]/95 border border-[#dfd5c7] px-1.5 py-0.5 text-[9px] font-medium text-[#5c5349]">
            {product.category || product.occasion?.[0] || 'Koleksi'}
          </span>
        </div>

        {/* Catatan tulisan tangan, nama, tag & harga ringkas */}
        <div className="pt-2 px-0.5 flex-1 flex flex-col justify-between gap-1.5">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-1">
              <span className="font-hand text-sm text-[#5e735c] leading-none truncate">
                ~ {handNote}
              </span>
              <span className="rounded-sm border border-dashed border-[#c98b93] bg-[#dfb3b8]/20 px-1 py-[1px] text-[9px] font-medium text-[#6e3f46] shrink-0">
                {tagCode}
              </span>
            </div>

            <h3 className="font-display text-xs sm:text-sm font-semibold text-[#26221e] line-clamp-1 leading-snug">
              {product.name}
            </h3>
          </div>

          <div className="pt-1 border-t border-dashed border-[#e3d9ca] space-y-1.5">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xs sm:text-[13px] font-semibold text-[#3f523e]">
                {formatRupiah(finalPrice)}
              </span>
              {hasDiscount && (
                <span className="text-[10px] text-[#8a7d70] line-through">
                  {formatRupiah(product.price)}
                </span>
              )}
            </div>

            {/* 2 Tombol CTA Kontekstual per Produk: 2D Builder & Lihat Detail */}
            <div
              className="grid grid-cols-2 gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => openCanvasBuilderFromProduct(product)}
                title="Kustomisasi di 2D Builder"
                className="h-7 px-1.5 rounded-md border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer truncate"
              >
                <Flower2 className="w-3 h-3 shrink-0" />
                <span className="truncate">2D Builder</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedKatalogProduct(product)}
                title="Lihat detail produk"
                className="h-7 px-1.5 rounded-md border border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] hover:border-[#c98b93] text-[#26221e] text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer truncate"
              >
                <Eye className="w-3 h-3 text-[#5e735c] shrink-0" />
                <span className="truncate">Lihat Detail</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const CustomOrderBanner = (
    <section
      aria-label="Banner buket custom Kembang Berseri"
      className="my-6 sm:my-7 rounded-2xl border border-[#c98b93]/60 bg-gradient-to-r from-[#fcf9f4] via-[#f7ecee] to-[#eff4ee] p-4 sm:p-6 shadow-[0_8px_22px_-12px_rgba(38,34,30,0.16)]"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#5e735c]/30 bg-[#5e735c]/12 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-[#3f523e]">
              Potongan Kertas Custom
            </span>
            <span className="font-hand text-base sm:text-lg text-[#8c5a60]">
              mau rangkai sendiri sesuai warna favoritmu?
            </span>
          </div>
          <h2 className="font-display text-base sm:text-xl font-semibold text-[#26221e]">
            Belum ketemu yang pas di katalog? Rangkai buket custom sendiri!
          </h2>
          <p className="text-xs sm:text-sm text-[#5c5349] leading-relaxed">
            Atur susunan tangkai bunga kawat, kertas wrapping, dan pita di kanvas
            2D lalu kirim ringkasannya langsung ke WhatsApp Kembang Berseri.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveRoute('bloomcraft')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5e735c] hover:bg-[#4e614c] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#fcf9f4] shrink-0 transition-colors cursor-pointer"
        >
          <Flower2 className="w-4 h-4" />
          <span>Buka Bouquet Builder</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-transparent text-[#26221e] pb-10 select-text">
      {/* Header Pencarian & Tab Momen Bergaya Label Kertas / Stiker */}
      <div className="sticky top-0 z-20 bg-[#f7f1e7]/95 backdrop-blur-md border-b border-[#dfd5c7] px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto space-y-2.5">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#786c60] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Cari buket wisuda, mawar blush, atau kado..."
                className="h-10 sm:h-11 w-full pl-9 pr-9 rounded-xl border-[#dfd5c7] bg-[#fcf9f4] text-[#26221e] placeholder:text-[#85786b] text-[14px] focus-visible:ring-[#5e735c]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="w-7 h-7 rounded-lg text-[#786c60] hover:text-[#26221e] hover:bg-[#efe6d8] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveRoute('chatbot')}
              className="h-10 w-10 p-0 sm:h-11 sm:w-auto sm:px-4 rounded-xl border-[#dfd5c7] bg-[#fcf9f4] hover:bg-[#dfb3b8]/25 hover:border-[#c98b93] text-[#26221e] text-xs sm:text-sm font-medium shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#5e735c] shrink-0" />
              <span className="hidden sm:inline">Tanya Rekomendasi</span>
            </Button>
          </div>

          {/* Tab Kategori Dinamis dari GET /api/v1/catalog */}
          <div
            role="tablist"
            aria-label="Filter kategori buket"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
          >
            {categoryTabs.map((category, idx) => {
              const isActive = selectedCategory === category;
              const stickerTilt = idx % 2 === 0 ? '-rotate-1' : 'rotate-1';
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`relative px-3 py-1 rounded-sm border text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${stickerTilt} ${
                    isActive
                      ? 'border-[#3f523e] bg-[#5e735c] text-[#fcf9f4] shadow-[2px_3px_0px_#c98b93] rotate-0'
                      : 'border-[#d6cab9] bg-[#fcf9f4] text-[#5c5349] shadow-[1px_2px_0px_#e4d9c8] hover:border-[#c98b93] hover:text-[#26221e]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Isi Lookbook Katalog */}
      <div className="max-w-6xl mx-auto px-4 py-5 sm:px-6 sm:py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="font-hand text-lg text-[#8c5a60]">
              ~ lembaran katalog buatan tangan
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#26221e]">
              Lookbook Buket Kembang Berseri
            </h1>
          </div>
          {!isCatalogLoading && !catalogError && (
            <span className="rounded-md border border-[#dfd5c7] bg-[#fcf9f4] px-2.5 py-1 text-xs font-medium text-[#5c5349]">
              {filteredProducts.length} buket ditampilkan
            </span>
          )}
        </div>

        {isCatalogLoading ? (
          <div
            aria-busy="true"
            aria-label="Memuat katalog produk"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
          >
            {Array.from({ length: 5 }).map((_, idx) => (
              <Card
                key={idx}
                className="rounded-xl border-[#dfd5c7] bg-[#fcf9f4] p-2 space-y-2"
              >
                <Skeleton className="aspect-square w-full rounded-lg bg-[#ede3d5]" />
                <Skeleton className="h-3.5 w-3/4 rounded-md bg-[#ede3d5]" />
                <Skeleton className="h-3.5 w-1/2 rounded-md bg-[#ede3d5]" />
              </Card>
            ))}
          </div>
        ) : catalogError ? (
          <Card className="bg-[#fcf9f4] rounded-2xl border-[#c98b93] p-6 text-center my-6 max-w-md mx-auto">
            <p className="text-sm text-[#26221e] leading-relaxed">
              {catalogError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={reloadCatalog}
              className="mt-4 rounded-xl border-[#dfd5c7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Coba lagi</span>
            </Button>
          </Card>
        ) : filteredProducts.length === 0 ? (
          <>
            <Card className="rounded-2xl border-[#dfd5c7] bg-[#fcf9f4] p-8 text-center my-4">
              <ShoppingBag className="w-8 h-8 text-[#5e735c] mx-auto mb-2" />
              <h3 className="font-display text-base font-semibold text-[#26221e]">
                Buket untuk momen ini belum ditemukan
              </h3>
              <p className="text-xs sm:text-sm text-[#5c5349] mt-1">
                Coba pilih tab momen lain atau reset pencarian.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                }}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#5e735c] hover:bg-[#4e614c] px-4 py-2 text-xs sm:text-sm font-medium text-[#fcf9f4] transition-colors cursor-pointer"
              >
                Tampilkan semua momen
              </button>
            </Card>
            {CustomOrderBanner}
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 items-start">
              {firstBatch.map((product, idx) => renderLookbookCard(product, idx))}
            </div>

            {CustomOrderBanner}

            {remainingBatch.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 items-start">
                {remainingBatch.map((product, idx) =>
                  renderLookbookCard(product, idx + splitIndex)
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};