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
      return <Ribbon className="w-4 h-4 text-[#c98b93] shrink-0" />;
    case 'filler':
      return <Leaf className="w-4 h-4 text-[#5e735c] shrink-0" />;
    case 'wrapping-front':
    case 'wrapping-back':
      return <Layers className="w-4 h-4 text-[#6e3f46] shrink-0" />;
    default:
      return <Flower2 className="w-4 h-4 text-[#c98b93] shrink-0" />;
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
      className="fixed inset-x-2 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] max-h-[42dvh] z-30 tablet-landscape:static tablet-landscape:inset-auto tablet-landscape:bottom-auto tablet-landscape:max-h-none tablet-landscape:h-full tablet-landscape:w-[260px] lg:w-[280px] shrink-0 flex flex-col rounded-[6px] tablet-landscape:rounded-none border border-[#cbbba7] tablet-landscape:border-y-0 tablet-landscape:border-r-0 tablet-landscape:border-l bg-[#f7f1e7]/95 shadow-[2px_3px_0px_#dfd4c3] tablet-landscape:shadow-none text-[#26221e] overflow-hidden select-none"
    >
      {/* Header Panel */}
      <div className="px-3 py-2.5 border-b border-dashed border-[#cbbba7] bg-[#fcf9f4] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[#5e735c] shrink-0" />
          <h2 className="font-display text-sm font-semibold text-[#26221e] truncate">
            Urutan Layer
          </h2>
          <span className="text-[11px] font-medium text-[#5c5349] tabular-nums">
            ({layerItems.length})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsLayerPanelOpen(false)}
          aria-label="Tutup panel layer"
          title="Tutup panel layer"
          className="w-8 h-8 rounded-[3px] flex items-center justify-center text-[#5c5349] hover:text-[#26221e] hover:bg-[#efe6d8] transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Daftar Layer (Lapisan paling atas di posisi teratas) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1.5">
        {layerItems.length === 0 ? (
          <div className="py-8 px-3 text-center text-xs text-[#5c5349]">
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
                className={`rounded-[3px] border px-2 py-1.5 transition-all cursor-pointer ${
                  item.isSelected
                    ? 'border-[#5e735c] bg-[#fffdfb] shadow-[2px_2px_0px_#c98b93]'
                    : 'border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#fffdfb] shadow-[1px_2px_0px_#e2d6c5]'
                } ${!item.visible ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-medium text-[#5c5349] tabular-nums w-4 text-center shrink-0">
                      {idx + 1}
                    </span>
                    {renderLayerIcon(item)}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#26221e] truncate">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[10px] leading-tight ${
                            item.isTopLocked
                              ? 'font-semibold text-[#6e3f46]'
                              : 'text-[#5c5349]'
                          }`}
                        >
                          {getLayerCategoryLabel(item)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kontrol Layer Ramah Sentuh */}
                <div
                  className="mt-1.5 pt-1.5 border-t border-dashed border-[#dfd5c7] flex items-center justify-between gap-1"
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
                      className="min-w-[36px] min-h-[36px] rounded-[3px] flex items-center justify-center text-[#5e735c] hover:bg-[#efe6d8] disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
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
                      className="min-w-[36px] min-h-[36px] rounded-[3px] flex items-center justify-center text-[#5e735c] hover:bg-[#efe6d8] disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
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
                      className="min-w-[36px] min-h-[36px] rounded-[3px] flex items-center justify-center text-[#26221e] hover:bg-[#efe6d8] transition cursor-pointer"
                    >
                      {item.visible ? (
                        <Eye className="w-3.5 h-3.5 text-[#5e735c]" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-[#8c8074]" />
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
                      className={`min-w-[36px] min-h-[36px] rounded-[3px] flex items-center justify-center hover:bg-[#efe6d8] transition cursor-pointer ${
                        item.isLocked ? 'text-[#6e3f46]' : 'text-[#5c5349]'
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
                      className="min-w-[36px] min-h-[36px] rounded-[3px] flex items-center justify-center text-[#6e3f46] hover:bg-[#dfb3b8]/30 transition cursor-pointer"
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
