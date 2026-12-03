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
    'min-w-[50px] sm:min-w-[60px] h-11 sm:h-12 px-1.5 sm:px-2 py-1 rounded-[2px] flex flex-col items-center justify-center gap-0.5 bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition-all text-[#26221e] cursor-pointer';

  return (
    <div
      role="toolbar"
      aria-label="Aksi elemen terpilih"
      className="absolute bottom-2.5 tablet-landscape:bottom-auto tablet-landscape:top-3 left-1/2 -translate-x-1/2 z-30 max-w-full px-2 flex items-center justify-center gap-1 sm:gap-2 bg-transparent border-0 p-0 shadow-none"
    >
      {!isWrapping && (
        <>
          <button
            type="button"
            onClick={bringForward}
            title="Naikkan lapisan"
            aria-label="Naikkan"
            className={baseButtonClass}
          >
            <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5e735c] shrink-0" />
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
            <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5e735c] shrink-0" />
            <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
              Turunkan
            </span>
          </button>
        </>
      )}

      <button
        type="button"
        onClick={flipHorizontal}
        title="Balik arah horizontal"
        aria-label="Balik"
        className={baseButtonClass}
      >
        <FlipHorizontal2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5e735c] shrink-0" />
        <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
          Balik
        </span>
      </button>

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
          <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5e735c] shrink-0" />
          <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
            Duplikat
          </span>
        </button>
      )}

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
        className="min-w-[50px] sm:min-w-[60px] h-11 sm:h-12 px-1.5 sm:px-2 py-1 rounded-[2px] flex flex-col items-center justify-center gap-0.5 bg-[#fcf9f4] hover:bg-[#dfb3b8]/30 border border-[#c98b93] shadow-[1px_2px_0px_#e2d6c5] active:scale-[0.98] transition-all text-[#6e3f46] cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="text-[10px] leading-tight font-medium whitespace-nowrap">
          Hapus
        </span>
      </button>
    </div>
  );
};