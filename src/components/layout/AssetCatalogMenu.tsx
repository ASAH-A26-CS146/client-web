import React, { useState } from 'react';
import { Flower2, FolderOpen, Layers, Leaf, Ribbon, RotateCcw } from 'lucide-react';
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

  const markAssetFailed = (id: string) => {
    setFailedAssetIds((prev) => ({ ...prev, [id]: true }));
  };

  const renderGridContent = () => {
    if (assetsError) {
      return (
        <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-destructive/30 bg-destructive/10">
          <p className="text-xs font-medium text-foreground max-w-[240px] leading-relaxed">
            {assetsError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reloadAssets}
            className="mt-2.5 rounded-md"
          >
            <RotateCcw className="w-3.5 h-3.5 text-destructive shrink-0" />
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
              className="rounded-lg border border-border bg-muted/40 p-2 flex flex-col items-center"
            >
              <Skeleton className="w-12 h-12 sm:w-14 sm:h-14 tablet-landscape:w-16 tablet-landscape:h-16 rounded-md my-0.5" />
              <Skeleton className="w-12 h-3 rounded-md mt-1.5" />
            </div>
          ))}
        </div>
      );
    }

    if (activeCategory === 'wrapping') {
      if (wrappings.length === 0) {
        return (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed border-border bg-muted/30">
            <FolderOpen className="w-6 h-6 text-muted-foreground mb-1.5" />
            <p className="text-xs font-medium text-foreground">
              Daftar Wrapping masih kosong
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[240px]">
              Belum ada varian wrapping aktif yang tersedia saat ini.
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
                className="group rounded-md border border-border/85 hover:border-primary/50 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm shadow-xs hover:shadow-sm active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center"
              >
                <div className="relative w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-md bg-transparent overflow-hidden">
                  {hasFailed ? (
                    <Flower2 className="w-5 h-5 text-muted-foreground" />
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

                <span className="w-full text-xs font-medium text-foreground leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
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
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed border-border bg-muted/30">
            <FolderOpen className="w-6 h-6 text-muted-foreground mb-1.5" />
            <p className="text-xs font-medium text-foreground">
              Daftar Fillers masih kosong
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[240px]">
              Belum ada pilihan filler aktif yang tersedia saat ini.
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
                className="group rounded-md border border-border/85 hover:border-primary/50 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm shadow-xs hover:shadow-sm active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-md bg-transparent overflow-hidden">
                  {hasFailed ? (
                    <Leaf className="w-5 h-5 text-muted-foreground" />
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

                <span className="w-full text-xs font-medium text-foreground leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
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
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed border-border bg-muted/30">
            <FolderOpen className="w-6 h-6 text-muted-foreground mb-1.5" />
            <p className="text-xs font-medium text-foreground">
              Daftar Others masih kosong
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[240px]">
              Belum ada pita atau aksesoris aktif yang tersedia saat ini.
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
                className="group rounded-md border border-border/85 hover:border-primary/50 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm shadow-xs hover:shadow-sm active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-md bg-transparent overflow-hidden">
                  {hasFailed ? (
                    <Ribbon className="w-5 h-5 text-muted-foreground" />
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

                <span className="w-full text-xs font-medium text-foreground leading-tight truncate mt-1">
                  {title}
                </span>
                {subtitle && (
                  <span className="w-full text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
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
        <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed border-border bg-muted/30">
          <FolderOpen className="w-6 h-6 text-muted-foreground mb-1.5" />
          <p className="text-xs font-medium text-foreground">
            Daftar Bunga masih kosong
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[240px]">
            Belum ada pilihan bunga aktif yang tersedia saat ini.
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
              className="group rounded-md border border-border/85 hover:border-primary/50 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm shadow-xs hover:shadow-sm active:scale-[0.98] transition-all p-1.5 sm:p-2 flex flex-col items-center text-center"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 tablet-landscape:w-14 tablet-landscape:h-14 flex items-center justify-center my-0.5 rounded-md bg-transparent overflow-hidden">
                {hasFailed ? (
                  <Flower2 className="w-5 h-5 text-muted-foreground" />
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

              <span className="w-full text-xs font-medium text-foreground leading-tight truncate mt-1">
                {title}
              </span>
              {subtitle && (
                <span className="w-full text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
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
      className="w-full flex-1 min-h-0 tablet-landscape:flex-none tablet-landscape:h-full tablet-landscape:w-[250px] desktop-landscape:w-[280px] bg-transparent border-0 shadow-none backdrop-blur-none flex flex-col z-20 select-none overflow-hidden"
    >
      {/* Open Tabs Container with Elevated Bunga & Wrapping Toggle Buttons */}
      <div className="px-2.5 pt-1.5 pb-1 tablet-landscape:px-3 tablet-landscape:pt-2 tablet-landscape:pb-1.5 bg-transparent border-0 shrink-0">
        <Tabs
          value={activeCategory}
          onValueChange={(val) => setActiveCategory(val as CatalogCategory)}
          className="w-full"
        >
          <TabsList className="flex items-center justify-center tablet-landscape:justify-start w-full h-8 gap-1.5 overflow-x-auto no-scrollbar bg-transparent border-0 p-0 shadow-none">
            <TabsTrigger
              value="bunga"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 h-8 text-xs font-medium shrink-0 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs data-[state=active]:bg-[#ec4899] dark:data-[state=active]:bg-[#f472b6] data-[state=active]:text-white dark:data-[state=active]:text-[#180814] data-[state=active]:border-transparent data-[state=active]:shadow-sm text-foreground transition-all"
            >
              <Flower2 className="w-3.5 h-3.5 shrink-0" />
              <span>Bunga</span>
            </TabsTrigger>
            <TabsTrigger
              value="fillers"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 h-8 text-xs font-medium shrink-0 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs data-[state=active]:bg-[#ec4899] dark:data-[state=active]:bg-[#f472b6] data-[state=active]:text-white dark:data-[state=active]:text-[#180814] data-[state=active]:border-transparent data-[state=active]:shadow-sm text-foreground transition-all"
            >
              <Leaf className="w-3.5 h-3.5 shrink-0" />
              <span>Fillers</span>
            </TabsTrigger>
            <TabsTrigger
              value="wrapping"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 h-8 text-xs font-medium shrink-0 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs data-[state=active]:bg-[#ec4899] dark:data-[state=active]:bg-[#f472b6] data-[state=active]:text-white dark:data-[state=active]:text-[#180814] data-[state=active]:border-transparent data-[state=active]:shadow-sm text-foreground transition-all"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Wrapping</span>
            </TabsTrigger>
            <TabsTrigger
              value="others"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 h-8 text-xs font-medium shrink-0 bg-muted/80 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs data-[state=active]:bg-[#ec4899] dark:data-[state=active]:bg-[#f472b6] data-[state=active]:text-white dark:data-[state=active]:text-[#180814] data-[state=active]:border-transparent data-[state=active]:shadow-sm text-foreground transition-all"
            >
              <Ribbon className="w-3.5 h-3.5 shrink-0" />
              <span>Others</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Scrollable Grid of Asset Cards */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-1.5 tablet-landscape:px-3 tablet-landscape:py-2 pb-safe">
        {renderGridContent()}
      </div>
    </aside>
  );
};
