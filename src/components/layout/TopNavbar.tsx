import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  Download,
  FileCode,
  FileImage,
  Flower2,
  Image as ImageIcon,
  Layers,
  Moon,
  Redo2,
  RotateCcw,
  Sun,
  Undo2,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import { APP_MENU_ITEMS } from '../../data/navigationConfig';
import { Button } from '../ui/button';

export const TopNavbar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeRoute,
    setActiveRoute,
    storeSettings,
    resetChatMessages,
    isCanvasAssetsReady,
    canUndo,
    canRedo,
    undo,
    redo,
    itemCount,
    isLayerPanelOpen,
    toggleLayerPanel,
    clearCanvas,
    exportCanvas,
    setIsPriceModalOpen,
  } = useCanvasContext();

  const [isExportOpen, setIsExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentMenu =
    APP_MENU_ITEMS.find((m) => m.id === activeRoute) || APP_MENU_ITEMS[0];
  const brandName = storeSettings?.storeProfile.brandName || 'Bloomcraft AI';

  const isBloomCraft = activeRoute === 'bloomcraft';

  return (
    <header className="h-14 sm:h-16 w-full px-3 sm:px-6 flex items-center justify-between gap-2 desktop-landscape:gap-4 shrink-0 z-30 bg-transparent border-b-0 shadow-none text-[#26221e]">
      {/* Kiri: Label Kertas Tertempel Selotip */}
      <div className="flex items-center min-w-0 shrink-0">
        {/* Mobile & Tablet Portrait: Potongan label tempel (tidak ditampilkan di BloomCraft) */}
        {!isBloomCraft && (
          <div className="desktop-landscape:hidden relative -rotate-1 rounded-[4px] border border-[#cbbba7] bg-[#fcf9f4] px-3 py-1 shadow-[2px_3px_0px_#dfd4c3]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-2.5 h-2.5 w-8 -rotate-3 border border-dashed border-[#c98b93] bg-[#dfb3b8]/65"
            />
            <h1 className="font-display text-sm sm:text-base font-semibold tracking-tight text-[#26221e] truncate">
              {currentMenu.label}
            </h1>
          </div>
        )}

        {/* Desktop & Tablet Landscape: Stiker Brand Tertempel + Kumpulan Tab Kertas */}
        <div className="hidden desktop-landscape:flex items-center gap-5 lg:gap-6 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRoute('home')}
            className="group relative -rotate-1 hover:rotate-0 inline-flex items-center gap-2 rounded-[4px] border border-[#cbbba7] bg-[#fcf9f4] px-3 py-1.5 text-base font-semibold text-[#26221e] shadow-[2px_3px_0px_#dfd4c3] hover:shadow-[3px_4px_0px_#c98b93] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {/* Potongan washi tape di atas logo */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-2.5 w-10 rotate-2 border border-dashed border-[#c98b93] bg-[#dfb3b8]/70"
            />
            <span className="w-7 h-7 rounded-[4px] border border-[#3f523e] bg-[#5e735c] flex items-center justify-center text-[#fcf9f4] shrink-0 group-hover:rotate-6 transition-transform">
              <Flower2 className="w-4 h-4" />
            </span>
            <span className="font-display text-lg tracking-tight">{brandName}</span>
          </button>

          <nav
            aria-label="Navigasi utama desktop"
            className="relative flex items-center gap-1.5 rounded-[6px] border border-dashed border-[#cbbba7] bg-[#f7f1e7]/90 px-2 py-1 shadow-[2px_3px_0px_#e2d6c5] shrink-0"
          >
            {APP_MENU_ITEMS.map((item, idx) => {
              const isActive = activeRoute === item.id;
              const tiltClass =
                idx % 2 === 0 ? '-rotate-1 hover:rotate-0' : 'rotate-1 hover:rotate-0';

              if (item.isCenterFeatured) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRoute(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative h-8 xl:min-w-[108px] px-3.5 rounded-[4px] rotate-1 hover:rotate-0 inline-flex items-center justify-center text-xs xl:text-sm font-semibold border border-[#c98b93] bg-[#dfb3b8]/65 hover:bg-[#dfb3b8]/90 text-[#26221e] shadow-[2px_2px_0px_#c98b93] transition-all active:translate-y-[1px] shrink-0 cursor-pointer ${
                      isActive
                        ? 'ring-2 ring-offset-1 ring-offset-[#f7f1e7] ring-[#5e735c]'
                        : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 right-2 h-2 w-6 -rotate-6 bg-[#5e735c]/30 border border-dashed border-[#5e735c]/50"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveRoute(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`h-8 xl:min-w-[82px] px-3 rounded-[4px] ${tiltClass} inline-flex items-center justify-center text-xs xl:text-sm transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? 'rotate-0 bg-[#5e735c] text-[#fcf9f4] border border-[#3f523e] shadow-[2px_2px_0px_#c98b93] font-semibold'
                      : 'bg-[#fcf9f4] text-[#5c5349] hover:text-[#26221e] border border-[#dfd5c7] hover:border-[#cbbba7] font-medium'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Kanan: Tombol-Tombol Potongan Kertas Tertempel */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {isBloomCraft && (
          <>
            {/* Strip tempelan Undo / Redo / Reset */}
            <div className="relative inline-flex items-center gap-1 rounded-[5px] border border-dashed border-[#cbbba7] bg-[#f7f1e7] p-1 -rotate-1 shadow-[2px_2px_0px_#dfd4c3] shrink-0">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 left-3 h-2 w-7 rotate-2 bg-[#dfb3b8]/65 border border-dashed border-[#c98b93]"
              />
              <button
                type="button"
                onClick={undo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z / Cmd+Z)"
                aria-label="Undo"
                className="h-8 w-8 sm:h-9 sm:w-9 p-0 inline-flex items-center justify-center rounded-[3px] bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] text-[#26221e] disabled:opacity-40 disabled:pointer-events-none shrink-0 transition cursor-pointer"
              >
                <Undo2 className="w-4 h-4 text-[#5e735c] shrink-0" />
              </button>

              <button
                type="button"
                onClick={redo}
                disabled={!canRedo}
                title="Redo (Ctrl+Y / Cmd+Shift+Z)"
                aria-label="Redo"
                className="h-8 w-8 sm:h-9 sm:w-9 p-0 inline-flex items-center justify-center rounded-[3px] bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[1px_2px_0px_#e2d6c5] text-[#26221e] disabled:opacity-40 disabled:pointer-events-none shrink-0 transition cursor-pointer"
              >
                <Redo2 className="w-4 h-4 text-[#5e735c] shrink-0" />
              </button>

              <button
                type="button"
                onClick={clearCanvas}
                disabled={!isCanvasAssetsReady || itemCount === 0}
                title="Reset kanvas"
                aria-label="Reset kanvas"
                className="h-8 w-8 sm:h-9 sm:w-9 p-0 inline-flex items-center justify-center rounded-[3px] bg-[#fcf9f4] hover:bg-[#dfb3b8]/30 border border-[#cbbba7] hover:border-[#c98b93] shadow-[1px_2px_0px_#e2d6c5] text-[#26221e] hover:text-[#6e3f46] disabled:opacity-40 disabled:pointer-events-none shrink-0 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={toggleLayerPanel}
                disabled={!isCanvasAssetsReady}
                title="Pengatur Layer"
                aria-label="Pengatur Layer"
                aria-pressed={isLayerPanelOpen}
                className={`h-8 w-8 sm:h-9 sm:w-9 p-0 inline-flex items-center justify-center rounded-[3px] border shadow-[1px_2px_0px_#e2d6c5] disabled:opacity-40 disabled:pointer-events-none shrink-0 transition cursor-pointer ${
                  isLayerPanelOpen
                    ? 'bg-[#5e735c] text-[#fcf9f4] border-[#3f523e]'
                    : 'bg-[#fcf9f4] hover:bg-[#f4ece0] border-[#cbbba7] text-[#5e735c]'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* Label Harga Tertempel */}
            <Button
              type="button"
              onClick={() => setIsPriceModalOpen(true)}
              disabled={!isCanvasAssetsReady}
              title="Estimasi Harga"
              aria-label="Estimasi Harga"
              className="relative rotate-1 hover:rotate-0 h-9 w-9 p-0 sm:h-10 sm:w-10 xl:w-auto xl:px-3.5 rounded-[4px] border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] shadow-[2px_3px_0px_#c98b93] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none hidden xl:block absolute -top-1.5 right-3 h-2 w-7 -rotate-3 bg-[#dfb3b8]/85 border border-dashed border-[#c98b93]"
              />
              <Calculator className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Estimasi Harga</span>
            </Button>

            {/* Potongan Kertas Export + Selotip */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExportOpen((prev) => !prev)}
                disabled={!isCanvasAssetsReady}
                title="Unduh rangkaian"
                aria-label="Unduh rangkaian"
                className="relative -rotate-1 hover:rotate-0 h-9 w-9 p-0 sm:h-10 sm:w-10 xl:w-auto xl:px-3 rounded-[4px] bg-[#fcf9f4] hover:bg-[#f4ece0] border border-[#cbbba7] shadow-[2px_3px_0px_#dfd4c3] text-[#26221e] text-xs shrink-0 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden xl:block absolute -top-1.5 left-2.5 h-2 w-6 rotate-3 bg-[#dfb3b8]/65 border border-dashed border-[#c98b93]"
                />
                <Download className="w-4 h-4 text-[#5e735c] shrink-0" />
                <span className="hidden xl:inline">Export</span>
                <ChevronDown className="hidden xl:inline w-3.5 h-3.5 text-[#5c5349]" />
              </Button>

              {isExportOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-[#fcf9f4] rounded-[6px] shadow-[3px_4px_0px_#dfd4c3] border border-[#cbbba7] p-1.5 z-50 rotate-[0.5deg]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 right-5 h-2.5 w-8 -rotate-2 bg-[#dfb3b8]/75 border border-dashed border-[#c98b93]"
                  />
                  <div className="px-2.5 py-1 text-xs font-medium text-[#5c5349] border-b border-dashed border-[#e5dccf] mb-1">
                    Unduh rangkaian
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      exportCanvas('png');
                      setIsExportOpen(false);
                    }}
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-[4px] flex items-center gap-2.5 text-left text-xs text-[#26221e] hover:bg-[#dfb3b8]/25 transition cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-[#5e735c] shrink-0" />
                    <div>
                      <div className="font-medium">Gambar PNG (HD)</div>
                      <div className="text-[11px] text-[#5c5349]">
                        Resolusi tinggi
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportCanvas('jpg');
                      setIsExportOpen(false);
                    }}
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-[4px] flex items-center gap-2.5 text-left text-xs text-[#26221e] hover:bg-[#dfb3b8]/25 transition cursor-pointer"
                  >
                    <FileImage className="w-4 h-4 text-[#5e735c] shrink-0" />
                    <div>
                      <div className="font-medium">Gambar JPG</div>
                      <div className="text-[11px] text-[#5c5349]">
                        Ukuran file ringan
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportCanvas('json');
                      setIsExportOpen(false);
                    }}
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-[4px] flex items-center gap-2.5 text-left text-xs text-[#26221e] hover:bg-[#dfb3b8]/25 transition cursor-pointer"
                  >
                    <FileCode className="w-4 h-4 text-[#5e735c] shrink-0" />
                    <div>
                      <div className="font-medium">Simpan proyek JSON</div>
                      <div className="text-[11px] text-[#5c5349]">
                        Data susunan kanvas
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Katalog Controls */}
        {activeRoute === 'katalog' && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveRoute('bloomcraft')}
            title="Rangkai Buket"
            aria-label="Rangkai Buket"
            className="rotate-1 hover:rotate-0 h-10 w-10 p-0 sm:h-11 sm:w-11 desktop-landscape:w-auto desktop-landscape:px-4 rounded-[4px] border border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#f4ece0] text-[#26221e] shadow-[2px_3px_0px_#dfd4c3] text-xs shrink-0 cursor-pointer"
          >
            <Flower2 className="w-4 h-4 text-[#c98b93] shrink-0" />
            <span className="hidden desktop-landscape:inline">BloomCraft</span>
          </Button>
        )}

        {/* ChatBot Controls */}
        {activeRoute === 'chatbot' && (
          <Button
            type="button"
            variant="outline"
            onClick={resetChatMessages}
            title="Reset Chat"
            aria-label="Reset Chat"
            className="rotate-1 hover:rotate-0 h-10 w-10 p-0 sm:h-11 sm:w-auto sm:px-4 rounded-[4px] border border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#f4ece0] text-[#26221e] shadow-[2px_3px_0px_#dfd4c3] text-xs shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#5e735c] shrink-0" />
            <span className="hidden sm:inline">Reset Chat</span>
          </Button>
        )}

        {/* Theme Mode Switcher */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Ubah ke Light Mode' : 'Ubah ke Dark Mode'}
          aria-label="Ubah tema tampilan"
          className="rotate-1 hover:rotate-0 h-9 w-9 sm:h-10 sm:w-10 p-0 rounded-[4px] border border-[#cbbba7] bg-[#fcf9f4] hover:bg-[#f4ece0] text-[#26221e] shadow-[2px_3px_0px_#dfd4c3] shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#c98b93]" />
          ) : (
            <Moon className="w-4 h-4 text-[#5e735c]" />
          )}
        </Button>
      </div>
    </header>
  );
};