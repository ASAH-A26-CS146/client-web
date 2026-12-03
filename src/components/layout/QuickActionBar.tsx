import React from 'react';
import { ArrowDown, ArrowUp, Copy, FlipHorizontal2, Trash2 } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';

export const QuickActionBar: React.FC = () => {
  const {
    activeObject,
    activeObjectCategory,
    bringForward,
    sendBackward,
    flipHorizontal,
    duplicateSelectedObject,
    deleteSelectedObject,
  } = useCanvasContext();

  if (!activeObject) return null;

  const isWrapping = activeObjectCategory === 'wrapping';
  const isOther = activeObjectCategory === 'others';

  const baseButtonClass =
    'min-w-[50px] sm:min-w-[60px] h-11 sm:h-12 px-1.5 sm:px-2 py-1 rounded-md flex flex-col items-center justify-center gap-0.5 bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition-all text-foreground';

  return (
    <div
      role="toolbar"
      aria-label="Aksi elemen terpilih"
      className="absolute bottom-2.5 tablet-landscape:bottom-auto tablet-landscape:top-3 left-1/2 -translate-x-1/2 z-30 max-w-full px-2 flex items-center justify-center gap-1 sm:gap-2 bg-transparent border-0 p-0 shadow-none"
    >
      {/* For Bunga, Fillers, & Others: Naikkan & Turunkan (Turunkan disabled untuk Others agar tetap di atas wrapping) */}
      {!isWrapping && (
        <>
          <button
            type="button"
            onClick={bringForward}
            title="Naikkan lapisan"
            aria-label="Naikkan"
            className={baseButtonClass}
          >
            <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
              Naikkan
            </span>
          </button>

          <button
            type="button"
            onClick={sendBackward}
            disabled={isOther}
            title={
              isOther
                ? 'Aksesoris terkunci di atas wrapping'
                : 'Turunkan lapisan'
            }
            aria-label="Turunkan"
            className={baseButtonClass}
          >
            <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
              Turunkan
            </span>
          </button>
        </>
      )}

      {/* Balik (Flip Horizontal) */}
      <button
        type="button"
        onClick={flipHorizontal}
        title="Balik arah horizontal"
        aria-label="Balik"
        className={baseButtonClass}
      >
        <FlipHorizontal2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
          Balik
        </span>
      </button>

      {/* Duplikat (untuk Bunga, Fillers, & Others) */}
      {!isWrapping && (
        <button
          type="button"
          onClick={() => void duplicateSelectedObject()}
          title={
            isOther
              ? 'Duplikat aksesoris'
              : activeObjectCategory === 'fillers'
                ? 'Duplikat filler'
                : 'Duplikat bunga'
          }
          aria-label="Duplikat"
          className={baseButtonClass}
        >
          <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
            Duplikat
          </span>
        </button>
      )}

      {/* Hapus */}
      <button
        type="button"
        onClick={deleteSelectedObject}
        title={
          isWrapping
            ? 'Hapus wrapping'
            : isOther
              ? 'Hapus aksesoris'
              : activeObjectCategory === 'fillers'
                ? 'Hapus filler'
                : 'Hapus bunga'
        }
        aria-label="Hapus"
        className="min-w-[50px] sm:min-w-[60px] h-11 sm:h-12 px-1.5 sm:px-2 py-1 rounded-md flex flex-col items-center justify-center gap-0.5 bg-muted/85 hover:bg-destructive/10 dark:bg-card/85 dark:hover:bg-destructive/15 backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm active:scale-[0.98] transition-all text-destructive"
      >
        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
          Hapus
        </span>
      </button>
    </div>
  );
};
