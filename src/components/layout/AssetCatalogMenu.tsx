import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flower2,
  FolderOpen,
  Layers,
  Leaf,
  Ribbon,
  RotateCcw,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { CatalogCategory } from '../../types/canvas.types';
import { resolveFrontLayerOpacity } from '../../utils/canvasLayerManager';
import { parseAssetTitleAndVariant } from '../../utils/formatters';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';

export const AssetCatalogMenu: React.FC = () => {
  const {
    flowers,
    fillers,
    wrappings,
    others,
    isAssetsLoading,
    isCanvasAssetsReady,
    assetsError,
    reloadAssets,
    activeCategory,
    setActiveCategory,
    addFlowerAsset,
    addFillerAsset,
    addOrReplaceWrapping,
    addOtherAsset,
  } = useCanvasContext();

  const [failedAssetIds, setFailedAssetIds] = useState<Record<string, boolean>>({});
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = tabListRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = tabListRef.current;
    updateScrollState();

    const rafId = window.requestAnimationFrame(updateScrollState);
    const timerId = window.setTimeout(updateScrollState, 150);

    let resizeObserver: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateScrollState();
      });
      resizeObserver.observe(el);
    }

    window.addEventListener('resize', updateScrollState);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [
    updateScrollState,
    activeCategory,
    flowers.length,
    fillers.length,
    wrappings.length,
    others.length,
  ]);

  const handleShiftTabs = (direction: 'left' | 'right') => {
    const el = tabListRef.current;
    if (!el) return;
    const step = Math.max(110, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const handleTabWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = tabListRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
      updateScrollState();
    }
  };

  const markAssetFailed = (id: string) => {
    setFailedAssetIds((prev) => ({ ...prev, [id]: true }));
  };

  const renderGridContent = () => {
    if (assetsError) {
      return (
        <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-[3px] border border-[#c98b93] bg-[#fcf9f4]">
          <p className="text-xs font-medium text-[#26221e] max-w-[240px] leading-relaxed">
            {assetsError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reloadAssets}
            className="mt-2.5 rounded-[2px] border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#8c5a60] shrink-0" />
            <span>Coba lagi</span>
          </Button>
        </div>
      );
    }

    if (isAssetsLoading || !isCanvasAssetsReady) {
      return (
        <div
          aria-busy="true"
          aria-label="Menyiapkan koleksi aset kanvas"
          className="grid grid-cols-4 md:portrait:grid-cols-6 lg:portrait:grid-cols-7 tablet-landscape:grid-cols-3 gap-2 pointer-events-none"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[2px] border border-[#dfd5c7] bg-[#fcf9f4] p-2 flex flex-col items-center"
            >
              <Skeleton className="w-12 h-12 sm:w-14 sm:h-14 tablet-landscape:w-16 tablet-landscape:h-16 rounded-[2px] bg-[#ede3d5] my-0.5" />
              <Skeleton className="w-12 h-3 rounded-[2px] bg-[#ede3d5] mt-1.5" />
            </div>
          ))}
        </div>
      );
    }

    if (activeCategory === 'wrapping') {
      if (wrappings.length === 0) {
        return (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-[2px] border border-dashed border-[#cbbba7] bg-[#fcf9f4]">
            <FolderOpen className="w-6 h-6 text-[#5e735c] mb-1.5" />
            <p className="text-xs font-medium text-[#26221e]">
              Daftar Wrapping masih kosong
            </p>
            <p className="font-hand text-base text-[#5c5349] mt-0.5 max-w-[240px]">
              belum ada kertas wrapping aktif
            </p>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-4 md:portrait:grid-cols-6 lg:portrait:grid-cols-7 tablet-landscape:grid-cols-3 gap-2">
          {wrappings.map((wrap) => {
            const hasFailed = Boolean(failedAssetIds[`wrap-${wrap.id}`]);
            const { title, subtitle } = parseAssetTitleAndVariant(wrap.name);
            return (
              <button
                key={wrap.id}
                type="button"
                onClick={() => void addOrReplaceWrapping(wrap)}
                className="group rounded-[2px] border border-[#cbbba7] hover:border-[#c98b93] bg-[#fcf9f4] hover:bg-[#fffdfb] shadow-[1px_2px_0px_#e2d6c5] hover:shadow-[2px_3px_0px_#dfb3b8] active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center cursor-pointer"
              >
                <div className="relative w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-[2px] bg-[#f7f1e7] border border-dashed border-[#dfd5c7] overflow-hidden">
                  {hasFailed ? (
                    <Flower2 className="w-5 h-5 text-[#5e735c]" />
                  ) : (
                    <>
                      <img
                        src={wrap.backImageUrl}
                        alt={`${wrap.name} Belakang`}
                        loading="lazy"
                        draggable={false}
                        onError={() => markAssetFailed(`wrap-${wrap.id}`)}
                        className="absolute inset-0 w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                      <img
                        src={wrap.frontImageUrl}
                        alt={`${wrap.name} Depan`}
                        loading="lazy"
                        draggable={false}
                        style={{
                          opacity: resolveFrontLayerOpacity(wrap.frontLayerOpacity),
                        }}
                        onError={() => markAssetFailed(`wrap-${wrap.id}`)}
                        className="absolute inset-0 w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </>
                  )}
                </div>

                <span className="w-full text-xs font-medium text-[#26221e] leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-[#5c5349] leading-tight truncate mt-0.5">
                    {subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (activeCategory === 'fillers') {
      if (fillers.length === 0) {
        return (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-[2px] border border-dashed border-[#cbbba7] bg-[#fcf9f4]">
            <FolderOpen className="w-6 h-6 text-[#5e735c] mb-1.5" />
            <p className="text-xs font-medium text-[#26221e]">
              Daftar Fillers masih kosong
            </p>
            <p className="font-hand text-base text-[#5c5349] mt-0.5 max-w-[240px]">
              belum ada dedaunan atau filler aktif
            </p>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-4 md:portrait:grid-cols-6 lg:portrait:grid-cols-7 tablet-landscape:grid-cols-3 gap-2">
          {fillers.map((asset) => {
            const hasFailed = Boolean(failedAssetIds[`filler-${asset.id}`]);
            const { title, subtitle } = parseAssetTitleAndVariant(asset.name);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => void addFillerAsset(asset)}
                className="group rounded-[2px] border border-[#cbbba7] hover:border-[#c98b93] bg-[#fcf9f4] hover:bg-[#fffdfb] shadow-[1px_2px_0px_#e2d6c5] hover:shadow-[2px_3px_0px_#dfb3b8] active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center cursor-pointer"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-[2px] bg-[#f7f1e7] border border-dashed border-[#dfd5c7] overflow-hidden">
                  {hasFailed ? (
                    <Leaf className="w-5 h-5 text-[#5e735c]" />
                  ) : (
                    <img
                      src={asset.thumbnailUrl || asset.imageUrl}
                      alt={asset.name}
                      loading="lazy"
                      draggable={false}
                      onError={() => markAssetFailed(`filler-${asset.id}`)}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>

                <span className="w-full text-xs font-medium text-[#26221e] leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-[#5c5349] leading-tight truncate mt-0.5">
                    {subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (activeCategory === 'others') {
      if (others.length === 0) {
        return (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-[2px] border border-dashed border-[#cbbba7] bg-[#fcf9f4]">
            <FolderOpen className="w-6 h-6 text-[#5e735c] mb-1.5" />
            <p className="text-xs font-medium text-[#26221e]">
              Daftar Others masih kosong
            </p>
            <p className="font-hand text-base text-[#5c5349] mt-0.5 max-w-[240px]">
              belum ada pita atau aksesoris aktif
            </p>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-4 md:portrait:grid-cols-6 lg:portrait:grid-cols-7 tablet-landscape:grid-cols-3 gap-2">
          {others.map((asset) => {
            const hasFailed = Boolean(failedAssetIds[`other-${asset.id}`]);
            const { title, subtitle } = parseAssetTitleAndVariant(asset.name);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => void addOtherAsset(asset)}
                className="group rounded-[2px] border border-[#cbbba7] hover:border-[#c98b93] bg-[#fcf9f4] hover:bg-[#fffdfb] shadow-[1px_2px_0px_#e2d6c5] hover:shadow-[2px_3px_0px_#dfb3b8] active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center cursor-pointer"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-[2px] bg-[#f7f1e7] border border-dashed border-[#dfd5c7] overflow-hidden">
                  {hasFailed ? (
                    <Ribbon className="w-5 h-5 text-[#c98b93]" />
                  ) : (
                    <img
                      src={asset.thumbnailUrl || asset.imageUrl}
                      alt={asset.name}
                      loading="lazy"
                      draggable={false}
                      onError={() => markAssetFailed(`other-${asset.id}`)}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>

                <span className="w-full text-xs font-medium text-[#26221e] leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-[#5c5349] leading-tight truncate mt-0.5">
                    {subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (flowers.length === 0) {
      return (
        <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-[2px] border border-dashed border-[#cbbba7] bg-[#fcf9f4]">
          <FolderOpen className="w-6 h-6 text-[#5e735c] mb-1.5" />
          <p className="text-xs font-medium text-[#26221e]">
            Daftar Bunga masih kosong
          </p>
          <p className="font-hand text-base text-[#5c5349] mt-0.5 max-w-[240px]">
            belum ada tangkai bunga aktif
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-4 md:portrait:grid-cols-6 lg:portrait:grid-cols-7 tablet-landscape:grid-cols-3 gap-2">
        {flowers.map((asset) => {
          const hasFailed = Boolean(failedAssetIds[`flower-${asset.id}`]);
          const { title, subtitle } = parseAssetTitleAndVariant(asset.name);
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => void addFlowerAsset(asset)}
              className="group rounded-[2px] border border-[#cbbba7] hover:border-[#c98b93] bg-[#fcf9f4] hover:bg-[#fffdfb] shadow-[1px_2px_0px_#e2d6c5] hover:shadow-[2px_3px_0px_#dfb3b8] active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center cursor-pointer"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-[2px] bg-[#f7f1e7] border border-dashed border-[#dfd5c7] overflow-hidden">
                {hasFailed ? (
                  <Flower2 className="w-5 h-5 text-[#5e735c]" />
                ) : (
                  <img
                    src={asset.thumbnailUrl || asset.imageUrl}
                    alt={asset.name}
                    loading="lazy"
                    draggable={false}
                    onError={() => markAssetFailed(`flower-${asset.id}`)}
                    className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                  />
                )}
              </div>

              <span className="w-full text-xs font-medium text-[#26221e] leading-tight truncate mt-1">
                {title}
              </span>
              {subtitle && (
                <span className="w-full text-[11px] text-[#5c5349] leading-tight truncate mt-0.5">
                  {subtitle}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <aside
      aria-label="Katalog elemen buket"
      className="w-full flex-1 min-h-0 tablet-landscape:flex-none tablet-landscape:h-full tablet-landscape:w-[250px] desktop-landscape:w-[280px] bg-[#f7f1e7]/90 border-t tablet-landscape:border-t-0 tablet-landscape:border-r border-[#dfd5c7] flex flex-col z-20 select-none overflow-hidden"
    >
      {/* Label Tab Bergaya Tag Kertas + Tombol Geser Kiri/Kanan */}
      <div className="px-2 pt-2 pb-1.5 tablet-landscape:px-2.5 tablet-landscape:pt-2.5 tablet-landscape:pb-2 bg-transparent border-b border-dashed border-[#dfd5c7] shrink-0">
        <Tabs
          value={activeCategory}
          onValueChange={(val) => setActiveCategory(val as CatalogCategory)}
          className="w-full"
        >
          <div className="flex items-center gap-1 min-w-0">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => handleShiftTabs('left')}
                aria-label="Geser tab kategori ke kiri"
                className="h-8 w-6 shrink-0 rounded-[2px] border border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#f4ece0] hover:border-[#c98b93] text-[#26221e] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}

            <TabsList
              ref={tabListRef}
              onScroll={updateScrollState}
              onWheel={handleTabWheel}
              className="flex-1 min-w-0 flex items-center justify-start h-8 gap-1.5 overflow-x-auto no-scrollbar bg-transparent border-0 p-0 shadow-none"
            >
              <TabsTrigger
                value="bunga"
                className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 h-8 text-xs font-semibold shrink-0 bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] data-[state=active]:bg-[#5e735c] data-[state=active]:text-[#fcf9f4] data-[state=active]:border-[#3f523e] data-[state=active]:shadow-[2px_2px_0px_#c98b93] text-[#26221e] transition-all cursor-pointer"
              >
                <Flower2 className="w-3.5 h-3.5 shrink-0" />
                <span>Bunga</span>
              </TabsTrigger>
              <TabsTrigger
                value="fillers"
                className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 h-8 text-xs font-semibold shrink-0 bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] data-[state=active]:bg-[#5e735c] data-[state=active]:text-[#fcf9f4] data-[state=active]:border-[#3f523e] data-[state=active]:shadow-[2px_2px_0px_#c98b93] text-[#26221e] transition-all cursor-pointer"
              >
                <Leaf className="w-3.5 h-3.5 shrink-0" />
                <span>Fillers</span>
              </TabsTrigger>
              <TabsTrigger
                value="wrapping"
                className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 h-8 text-xs font-semibold shrink-0 bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] data-[state=active]:bg-[#5e735c] data-[state=active]:text-[#fcf9f4] data-[state=active]:border-[#3f523e] data-[state=active]:shadow-[2px_2px_0px_#c98b93] text-[#26221e] transition-all cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Wrapping</span>
              </TabsTrigger>
              <TabsTrigger
                value="others"
                className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 h-8 text-xs font-semibold shrink-0 bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] data-[state=active]:bg-[#5e735c] data-[state=active]:text-[#fcf9f4] data-[state=active]:border-[#3f523e] data-[state=active]:shadow-[2px_2px_0px_#c98b93] text-[#26221e] transition-all cursor-pointer"
              >
                <Ribbon className="w-3.5 h-3.5 shrink-0" />
                <span>Others</span>
              </TabsTrigger>
            </TabsList>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => handleShiftTabs('right')}
                aria-label="Geser tab kategori ke kanan"
                className="h-8 w-6 shrink-0 rounded-[2px] border border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#f4ece0] hover:border-[#c98b93] text-[#26221e] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </Tabs>
      </div>

      {/* Daftar Bahan Kriya */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-2 tablet-landscape:px-3 tablet-landscape:py-2.5 pb-safe">
        {renderGridContent()}
      </div>
    </aside>
  );
};