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
    <header className="h-14 sm:h-16 w-full px-4 sm:px-6 flex items-center justify-between gap-2 desktop-landscape:gap-4 shrink-0 z-30 bg-transparent border-b-0 shadow-none">
      {/* Left: Active Page Title (Mobile & Tablet Portrait, kecuali BloomCraft) OR Brand Identity + Wrapped Pill Navigation in One Left-Anchored Group (Desktop & Tablet Landscape) */}
      <div className="flex items-center min-w-0 shrink-0">
        {/* Mobile & Tablet Portrait: Active Page Title directly on left (tidak ditampilkan pada BloomCraft) */}
        {!isBloomCraft && (
          <h1 className="desktop-landscape:hidden text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
            {currentMenu.label}
          </h1>
        )}

        {/* Desktop & Tablet Landscape (>= 1024px & landscape): Left-Anchored Logo + Nav Pill Group */}
        <div className="hidden desktop-landscape:flex items-center gap-6 lg:gap-8 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRoute('home')}
            className="inline-flex items-center gap-2.5 text-base font-semibold text-foreground tracking-tight whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
          >
            <span className="w-8 h-8 rounded-md bg-[#ec4899] dark:bg-[#f472b6] flex items-center justify-center text-white dark:text-[#180814] shadow-2xs shrink-0">
              <Flower2 className="w-4 h-4" />
            </span>
            <span>{brandName}</span>
          </button>

          <nav
            aria-label="Navigasi utama desktop"
            className="flex items-center gap-1 rounded-lg border border-border/65 bg-muted/45 dark:bg-card/45 backdrop-blur-md p-1 shadow-xs shrink-0"
          >
            {APP_MENU_ITEMS.map((item) => {
              const isActive = activeRoute === item.id;

              if (item.isCenterFeatured) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRoute(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`h-9 xl:min-w-[112px] px-4 rounded-md inline-flex items-center justify-center text-xs xl:text-sm font-semibold bg-[#ec4899]/90 hover:bg-[#ec4899] dark:bg-[#f472b6]/90 dark:hover:bg-[#f472b6] backdrop-blur-sm text-white dark:text-[#180814] shadow-xs ring-1 ring-inset ring-white/20 transition-all active:scale-[0.99] shrink-0 ${
                      isActive
                        ? 'ring-2 ring-offset-1 ring-offset-background ring-[#ec4899] dark:ring-[#f472b6]'
                        : ''
                    }`}
                  >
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
                  className={`h-9 xl:min-w-[84px] px-3 xl:px-3.5 rounded-md inline-flex items-center justify-center text-xs xl:text-sm transition-all shrink-0 ${
                    isActive
                      ? 'bg-card/75 dark:bg-muted/65 backdrop-blur-sm text-[#ec4899] dark:text-[#f472b6] border border-border/70 shadow-xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card/45 dark:hover:bg-muted/40 font-medium border border-transparent'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Right: Contextual Page Actions + Light/Dark Theme Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* BloomCraft Controls: Tombol Undo, Redo, Reset Icon-Only Timbul + Estimasi Harga + Export */}
        {isBloomCraft && (
          <>
            <div className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 shadow-none shrink-0">
              <button
                type="button"
                onClick={undo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z / Cmd+Z)"
                aria-label="Undo"
                className="h-9 w-9 sm:h-10 sm:w-10 p-0 inline-flex items-center justify-center rounded-md bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm text-foreground disabled:opacity-40 disabled:pointer-events-none shrink-0 transition"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={redo}
                disabled={!canRedo}
                title="Redo (Ctrl+Y / Cmd+Shift+Z)"
                aria-label="Redo"
                className="h-9 w-9 sm:h-10 sm:w-10 p-0 inline-flex items-center justify-center rounded-md bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm text-foreground disabled:opacity-40 disabled:pointer-events-none shrink-0 transition"
              >
                <Redo2 className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={clearCanvas}
                disabled={!isCanvasAssetsReady || itemCount === 0}
                title="Reset kanvas"
                aria-label="Reset kanvas"
                className="h-9 w-9 sm:h-10 sm:w-10 p-0 inline-flex items-center justify-center rounded-md bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm text-foreground hover:text-[#ec4899] dark:hover:text-[#f472b6] disabled:opacity-40 disabled:pointer-events-none shrink-0 transition"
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
                className={`h-9 w-9 sm:h-10 sm:w-10 p-0 inline-flex items-center justify-center rounded-md backdrop-blur-sm border shadow-xs hover:shadow-sm disabled:opacity-40 disabled:pointer-events-none shrink-0 transition ${
                  isLayerPanelOpen
                    ? 'bg-[#ec4899] dark:bg-[#f472b6] text-white dark:text-[#180814] border-transparent'
                    : 'bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card border-border/85 text-foreground'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
              </button>
            </div>

            <Button
              type="button"
              onClick={() => setIsPriceModalOpen(true)}
              disabled={!isCanvasAssetsReady}
              title="Estimasi Harga"
              aria-label="Estimasi Harga"
              className="h-9 w-9 p-0 sm:h-10 sm:w-10 xl:w-auto xl:px-3.5 rounded-md bg-[#ec4899] hover:bg-[#db2777] dark:bg-[#f472b6] dark:hover:bg-[#ec4899] text-white dark:text-[#180814] shadow-xs hover:shadow-sm ring-1 ring-inset ring-white/20 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Calculator className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Estimasi Harga</span>
            </Button>

            <div className="relative shrink-0" ref={dropdownRef}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExportOpen((prev) => !prev)}
                disabled={!isCanvasAssetsReady}
                title="Unduh rangkaian"
                aria-label="Unduh rangkaian"
                className="h-9 w-9 p-0 sm:h-10 sm:w-10 xl:w-auto xl:px-2.5 rounded-md bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm text-foreground text-xs shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline">Export</span>
                <ChevronDown className="hidden xl:inline w-3.5 h-3.5 text-muted-foreground" />
              </Button>

              {isExportOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-card rounded-lg shadow-lg border border-border p-1 z-50">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Unduh rangkaian
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      exportCanvas('png');
                      setIsExportOpen(false);
                    }}
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-md flex items-center gap-2.5 text-left text-xs text-foreground hover:bg-accent transition"
                  >
                    <ImageIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div>
                      <div className="font-medium">Gambar PNG (HD)</div>
                      <div className="text-[11px] text-muted-foreground">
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
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-md flex items-center gap-2.5 text-left text-xs text-foreground hover:bg-accent transition"
                  >
                    <FileImage className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div>
                      <div className="font-medium">Gambar JPG</div>
                      <div className="text-[11px] text-muted-foreground">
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
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-md flex items-center gap-2.5 text-left text-xs text-foreground hover:bg-accent transition"
                  >
                    <FileCode className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div>
                      <div className="font-medium">Simpan proyek JSON</div>
                      <div className="text-[11px] text-muted-foreground">
                        Data susunan kanvas
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Katalog Controls: Tombol Kanvas BloomCraft */}
        {activeRoute === 'katalog' && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveRoute('bloomcraft')}
            title="Rangkai Buket"
            aria-label="Rangkai Buket"
            className="h-10 w-10 p-0 sm:h-11 sm:w-11 desktop-landscape:w-auto desktop-landscape:px-4 rounded-md shadow-2xs text-xs shrink-0"
          >
            <Flower2 className="w-4 h-4 text-[#ec4899] dark:text-[#f472b6] shrink-0" />
            <span className="hidden desktop-landscape:inline">BloomCraft</span>
          </Button>
        )}

        {/* ChatBot Controls: Reset Chat */}
        {activeRoute === 'chatbot' && (
          <Button
            type="button"
            variant="outline"
            onClick={resetChatMessages}
            title="Reset Chat"
            aria-label="Reset Chat"
            className="h-10 w-10 p-0 sm:h-11 sm:w-auto sm:px-4 rounded-md shadow-2xs text-xs shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Reset Chat</span>
          </Button>
        )}

        {/* Light / Dark Mode Switcher (Selalu tersedia di kanan header; permukaan timbul di BloomCraft) */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Ubah ke Light Mode' : 'Ubah ke Dark Mode'}
          aria-label="Ubah tema tampilan"
          className={
            isBloomCraft
              ? 'h-9 w-9 sm:h-10 sm:w-10 p-0 rounded-md bg-muted/85 hover:bg-muted dark:bg-card/85 dark:hover:bg-card backdrop-blur-sm border border-border/85 shadow-xs hover:shadow-sm shrink-0'
              : 'h-10 w-10 sm:h-11 sm:w-11 p-0 rounded-md shadow-2xs shrink-0'
          }
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#f472b6]" />
          ) : (
            <Moon className="w-4 h-4 text-foreground" />
          )}
        </Button>
      </div>
    </header>
  );
};
