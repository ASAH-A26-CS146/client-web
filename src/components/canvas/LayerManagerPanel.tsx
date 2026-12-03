import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Flower2,
  Layers,
  Leaf,
  Lock,
  Ribbon,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { CanvasLayerSummary } from '../../types/canvas.types';

function renderLayerIcon(item: CanvasLayerSummary) {
  switch (item.role) {
    case 'other':
      return <Ribbon className="w-4 h-4 text-[#ec4899] dark:text-[#f472b6] shrink-0" />;
    case 'filler':
      return <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    case 'wrapping-front':
    case 'wrapping-back':
      return <Layers className="w-4 h-4 text-[#7c3aed] dark:text-[#9b6bff] shrink-0" />;
    default:
      return <Flower2 className="w-4 h-4 text-[#ec4899] dark:text-[#f472b6] shrink-0" />;
  }
}

function getLayerCategoryLabel(item: CanvasLayerSummary): string {
  if (item.role === 'other') return 'Atas Wrapping';
  if (item.role === 'filler') return 'Filler';
  if (item.role === 'wrapping-front' || item.role === 'wrapping-back') {
    return 'Wrapping';
  }
  return 'Bunga';
}

export const LayerManagerPanel: React.FC = () => {
  const {
    isLayerPanelOpen,
    setIsLayerPanelOpen,
    layerItems,
    selectLayerById,
    moveLayerById,
    toggleLayerVisibility,
    toggleLayerLock,
    deleteLayerById,
  } = useCanvasContext();

  if (!isLayerPanelOpen) return null;

  return (
    <aside
      aria-label="Pengatur layer kanvas"
      className="fixed inset-x-2 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] max-h-[42dvh] z-30 tablet-landscape:static tablet-landscape:inset-auto tablet-landscape:bottom-auto tablet-landscape:max-h-none tablet-landscape:h-full tablet-landscape:w-[260px] lg:w-[280px] tablet-landscape:my-2 tablet-landscape:mr-2 shrink-0 flex flex-col rounded-md border border-border/85 bg-muted/90 dark:bg-card/90 backdrop-blur-md shadow-sm text-foreground overflow-hidden select-none"
    >
      {/* Panel Header */}
      <div className="px-3 py-2.5 border-b border-border/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[#ec4899] dark:text-[#f472b6] shrink-0" />
          <h2 className="text-xs font-semibold text-foreground truncate">
            Urutan Layer
          </h2>
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            ({layerItems.length})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsLayerPanelOpen(false)}
          aria-label="Tutup panel layer"
          title="Tutup panel layer"
          className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background/60 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Layer List (Topmost visual layer first) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1.5">
        {layerItems.length === 0 ? (
          <div className="py-8 px-3 text-center text-xs text-muted-foreground">
            Belum ada elemen di kanvas. Tambahkan bunga, filler, wrapping, atau
            aksesoris dari katalog.
          </div>
        ) : (
          layerItems.map((item, idx) => {
            const isWrapping = item.category === 'wrapping';
            return (
              <div
                key={item.id}
                onClick={() => selectLayerById(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectLayerById(item.id);
                  }
                }}
                className={`rounded-md border px-2 py-1.5 transition-all cursor-pointer ${
                  item.isSelected
                    ? 'border-[#ec4899]/70 dark:border-[#f472b6]/70 bg-background/85 shadow-xs'
                    : 'border-border/75 bg-background/45 hover:bg-background/70'
                } ${!item.visible ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-medium text-muted-foreground tabular-nums w-4 text-center shrink-0">
                      {idx + 1}
                    </span>
                    {renderLayerIcon(item)}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[10px] leading-tight ${
                            item.isTopLocked
                              ? 'font-medium text-[#ec4899] dark:text-[#f472b6]'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {getLayerCategoryLabel(item)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Touch-friendly Layer Controls */}
                <div
                  className="mt-1.5 pt-1.5 border-t border-border/50 flex items-center justify-between gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={isWrapping || !item.canMoveUp}
                      onClick={() => moveLayerById(item.id, 'up')}
                      title={
                        isWrapping
                          ? 'Posisi wrapping otomatis mengapit bunga'
                          : 'Naikkan layer'
                      }
                      aria-label={`Naikkan ${item.name}`}
                      className="min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-foreground hover:bg-muted/80 disabled:opacity-35 disabled:pointer-events-none transition"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isWrapping || !item.canMoveDown}
                      onClick={() => moveLayerById(item.id, 'down')}
                      title={
                        item.isTopLocked
                          ? 'Aksesoris terkunci di atas wrapping'
                          : isWrapping
                            ? 'Posisi wrapping otomatis mengapit bunga'
                            : 'Turunkan layer'
                      }
                      aria-label={`Turunkan ${item.name}`}
                      className="min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-foreground hover:bg-muted/80 disabled:opacity-35 disabled:pointer-events-none transition"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => toggleLayerVisibility(item.id)}
                      title={item.visible ? 'Sembunyikan layer' : 'Tampilkan layer'}
                      aria-label={
                        item.visible
                          ? `Sembunyikan ${item.name}`
                          : `Tampilkan ${item.name}`
                      }
                      className="min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-foreground hover:bg-muted/80 transition"
                    >
                      {item.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleLayerLock(item.id)}
                      title={item.isLocked ? 'Buka kunci posisi' : 'Kunci posisi'}
                      aria-label={
                        item.isLocked
                          ? `Buka kunci ${item.name}`
                          : `Kunci ${item.name}`
                      }
                      className={`min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center hover:bg-muted/80 transition ${
                        item.isLocked
                          ? 'text-[#ec4899] dark:text-[#f472b6]'
                          : 'text-foreground'
                      }`}
                    >
                      {item.isLocked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteLayerById(item.id)}
                      title={`Hapus ${item.name}`}
                      aria-label={`Hapus ${item.name}`}
                      className="min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-destructive hover:bg-destructive/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
