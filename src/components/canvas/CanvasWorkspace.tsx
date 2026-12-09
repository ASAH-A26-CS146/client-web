import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, Point, Rect, Shadow } from 'fabric';
import { Loader2, Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import { formatRupiah } from '../../utils/formatters';
import { useResponsiveCanvas } from '../../hooks/useResponsiveCanvas';
import {
  applyObjectConstraints,
  computeNormalizedScale,
  enforceLayerOrder,
  loadFabricImageSafe,
  resolveFrontLayerOpacity,
  syncWrappingPartner,
} from '../../utils/canvasLayerManager';
import { QuickActionBar } from '../layout/QuickActionBar';

const ARTBOARD_SAFE_MARGIN = 28;

export const CanvasWorkspace: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const hasLoadedStarterRef = useRef<boolean>(false);

  const {
    activeRoute,
    isPriceModalOpen,
    selectedKatalogProduct,
    flowers,
    wrappings,
    isCanvasAssetsReady,
    canvasAssetsProgress,
    assetsError,
    reloadAssets,
    canvas,
    setCanvas,
    setArtboardRef,
    artboardSize,
    zoom,
    setZoomLevel,
    syncZoomState,
    setFitToScreenFn,
    saveHistory,
    builderPreferenceContext,
    setBuilderPreferenceContext,
  } = useCanvasContext();

  const saveHistoryRef = useRef(saveHistory);
  saveHistoryRef.current = saveHistory;

  const fitToScreenRef = useRef<(() => void) | null>(null);

  const [isPanningMode, setIsPanningMode] = useState(false);

  // Pusatkan & sesuaikan artboard dengan ruang napas aman agar bayangan & sisi atas/kiri tidak terpotong
  const centerArtboardWithMargin = useCallback(
    (targetCanvas: Canvas, containerEl: HTMLDivElement) => {
      const vw = containerEl.clientWidth || 800;
      const vh = containerEl.clientHeight || 600;
      const bw = artboardSize.width || 520;
      const bh = artboardSize.height || 580;

      const availW = Math.max(160, vw - ARTBOARD_SAFE_MARGIN * 2);
      const availH = Math.max(160, vh - ARTBOARD_SAFE_MARGIN * 2 - 24);
      const fitScale = Math.min(availW / bw, availH / bh, 1);
      const clampedScale = Math.min(Math.max(fitScale, 0.15), 3.0);

      const offsetX = (vw - bw * clampedScale) / 2;
      const offsetY = (vh - bh * clampedScale) / 2 + 8;

      targetCanvas.setViewportTransform([
        clampedScale,
        0,
        0,
        clampedScale,
        offsetX,
        offsetY,
      ]);
      targetCanvas.requestRenderAll();
      syncZoomState(Math.round(clampedScale * 100));
    },
    [artboardSize.width, artboardSize.height, syncZoomState]
  );

  // Initialize Fabric.js Canvas once on mount with React 18 Strict Mode safe cleanup
  useEffect(() => {
    const canvasEl = canvasElRef.current;
    const containerEl = containerRef.current;
    if (!canvasEl || !containerEl) return;

    const fabricCanvas = new Canvas(canvasEl, {
      width: containerEl.clientWidth || 800,
      height: containerEl.clientHeight || 600,
      selection: false,
      interactive: true,
      preserveObjectStacking: true,
      stopContextMenu: true,
      fireRightClick: false,
      allowTouchScrolling: false,
      enableRetinaScaling: true,
    });

    // Pastikan upper-canvas Fabric.js selalu menerima pointer/touch untuk drag & rotate
    if (fabricCanvas.upperCanvasEl) {
      fabricCanvas.upperCanvasEl.style.touchAction = 'none';
      fabricCanvas.upperCanvasEl.style.pointerEvents = 'auto';
    }

    // Main Artboard Surface dengan bayangan lembut yang tidak terpotong
    const artboard = new Rect({
      left: 0,
      top: 0,
      width: artboardSize.width || 520,
      height: artboardSize.height || 580,
      rx: 8,
      ry: 8,
      fill: '#FCF9F4',
      stroke: '#D6C9B6',
      strokeWidth: 1.5,
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
      hoverCursor: 'default',
      shadow: new Shadow({
        color: 'rgba(38, 34, 30, 0.12)',
        blur: 18,
        offsetX: 0,
        offsetY: 6,
      }),
    });
    Object.assign(artboard, {
      id: 'bloomcraft-artboard',
      name: 'Artboard',
      isArtboard: true,
    });

    fabricCanvas.add(artboard);
    centerArtboardWithMargin(fabricCanvas, containerEl);

    setArtboardRef(artboard);
    setCanvas(fabricCanvas);

    return () => {
      hasLoadedStarterRef.current = false;
      setCanvas(null);
      setArtboardRef(null);
      void fabricCanvas.dispose();
    };
  }, [
    setCanvas,
    setArtboardRef,
    artboardSize.width,
    artboardSize.height,
    centerArtboardWithMargin,
  ]);

  // Load initial bouquet arrangement once Full Asset Preloading Gate completes (isCanvasAssetsReady === true)
  useEffect(() => {
    // Jika ada builderPreset / baseProductId dari AI Chatbot, lewati starter bouquet agar preset AI tidak tertimpa
    if (
      builderPreferenceContext?.builderPreset ||
      builderPreferenceContext?.baseProductId
    ) {
      hasLoadedStarterRef.current = true;
      return;
    }

    if (
      !canvas ||
      !isCanvasAssetsReady ||
      hasLoadedStarterRef.current ||
      (flowers.length === 0 && wrappings.length === 0)
    ) {
      return;
    }

    let isCancelled = false;

    const centerX = (artboardSize.width || 520) / 2;
    const centerY = (artboardSize.height || 580) / 2;

    const loadStarterArrangement = async () => {
      try {
        // 1. Load Wrapping Pair (backImageUrl + frontImageUrl) with safe CORS loader
        const firstWrap = wrappings[0] as unknown as
          | (typeof wrappings)[number] & {
              back_image_url?: string;
              front_image_url?: string;
              default_height_px?: number;
              base_price?: number;
            }
          | undefined;

        const backUrl = firstWrap?.backImageUrl ?? firstWrap?.back_image_url;
        const frontUrl = firstWrap?.frontImageUrl ?? firstWrap?.front_image_url;

        if (firstWrap && backUrl && frontUrl && !isCancelled) {
          try {
            const [backImg, frontImg] = await Promise.all([
              loadFabricImageSafe(backUrl),
              loadFabricImageSafe(frontUrl),
            ]);
            if (isCancelled) return;

            const wrapTargetDim =
              firstWrap.defaultHeightPx ?? firstWrap.default_height_px ?? 360;
            const sharedScale = computeNormalizedScale(frontImg, wrapTargetDim);
            const groupId = `starter-wrap-${firstWrap.id}`;
            const wrapBasePrice = firstWrap.basePrice ?? firstWrap.base_price ?? 0;
            const resolvedFrontOpacity = resolveFrontLayerOpacity(
              firstWrap.frontLayerOpacity
            );

            const commonWrapTransform = {
              left: centerX,
              top: centerY + 25,
              originX: 'center' as const,
              originY: 'center' as const,
              scaleX: sharedScale,
              scaleY: sharedScale,
              angle: 0,
            };

            backImg.set({
              ...commonWrapTransform,
              opacity: 1,
            });
            Object.assign(backImg, {
              id: `${groupId}-back`,
              layerId: groupId,
              name: `Wrapping ${firstWrap.name}`,
              assetName: firstWrap.name,
              assetId: firstWrap.id,
              wrappingId: firstWrap.id,
              wrappingName: firstWrap.name,
              frontLayerOpacity: resolvedFrontOpacity,
              basePrice: wrapBasePrice,
              assetCategory: 'wrapping',
              category: 'wrapping',
              layerRole: 'wrapping-back',
              wrappingRole: 'wrapping-back',
              wrappingGroupId: groupId,
              isLocked: false,
              targetMaxDimension: wrapTargetDim,
            });

            frontImg.set({
              ...commonWrapTransform,
              opacity: resolvedFrontOpacity,
            });
            Object.assign(frontImg, {
              id: `${groupId}-front`,
              layerId: groupId,
              name: `Wrapping ${firstWrap.name}`,
              assetName: firstWrap.name,
              assetId: firstWrap.id,
              wrappingId: firstWrap.id,
              wrappingName: firstWrap.name,
              frontLayerOpacity: resolvedFrontOpacity,
              basePrice: wrapBasePrice,
              assetCategory: 'wrapping',
              category: 'wrapping',
              layerRole: 'wrapping-front',
              wrappingRole: 'wrapping-front',
              wrappingGroupId: groupId,
              isLocked: false,
              targetMaxDimension: wrapTargetDim,
            });

            applyObjectConstraints(backImg);
            applyObjectConstraints(frontImg);
            canvas.add(backImg, frontImg);
            syncWrappingPartner(canvas, frontImg);
          } catch (wrapErr) {
            console.warn('[CanvasWorkspace] Gagal memuat wrapping awal:', wrapErr);
          }
        }

        // 2. Load Starter Flowers from dynamic flowers list (Sandwiched between Belakang & Depan)
        const flowerPositions =
          flowers.length >= 3
            ? [
                { asset: flowers[0], x: centerX, y: centerY - 45, angle: 0 },
                { asset: flowers[1], x: centerX - 55, y: centerY - 20, angle: -14 },
                { asset: flowers[2], x: centerX + 55, y: centerY - 20, angle: 14 },
              ]
            : flowers.length === 2
              ? [
                  { asset: flowers[0], x: centerX - 30, y: centerY - 35, angle: -10 },
                  { asset: flowers[1], x: centerX + 30, y: centerY - 35, angle: 10 },
                ]
              : flowers.length === 1
                ? [{ asset: flowers[0], x: centerX, y: centerY - 40, angle: 0 }]
                : [];

        for (const item of flowerPositions) {
          if (!item.asset || isCancelled) continue;
          const flowerAsset = item.asset as typeof item.asset & {
            image_url?: string;
            file_name?: string;
            unit_price?: number;
            default_height_px?: number;
          };
          const flowerUrl = flowerAsset.imageUrl ?? flowerAsset.image_url;
          if (!flowerUrl) continue;

          try {
            const img = await loadFabricImageSafe(flowerUrl);
            if (isCancelled) return;

            const flowerTargetDim =
              flowerAsset.defaultHeightPx ?? flowerAsset.default_height_px ?? 150;
            const flowerUnitPrice =
              flowerAsset.unitPrice ?? flowerAsset.unit_price ?? 0;
            const flowerFileName = flowerAsset.fileName ?? flowerAsset.file_name;

            img.set({
              left: item.x,
              top: item.y,
              originX: 'center',
              originY: 'center',
              angle: item.angle,
            });

            const starterFlowerId = `starter-${flowerAsset.id}-${Math.random().toString(36).slice(2, 6)}`;
            Object.assign(img, {
              id: starterFlowerId,
              layerId: starterFlowerId,
              name: flowerAsset.name,
              assetName: flowerAsset.name,
              fileName: flowerFileName,
              assetId: flowerAsset.id,
              unitPrice: flowerUnitPrice,
              assetCategory: 'bunga',
              category: 'bunga',
              layerRole: 'flower',
              isLocked: false,
              targetMaxDimension: flowerTargetDim,
            });

            applyObjectConstraints(img, flowerTargetDim);
            canvas.add(img);
          } catch (flowerErr) {
            console.warn(
              `[CanvasWorkspace] Gagal memuat bunga awal "${flowerAsset.name}":`,
              flowerErr
            );
          }
        }

        // 3. Enforce Z-Index Sandwich Order (Belakang at bottom, Bunga in middle, Depan on top)
        if (!isCancelled) {
          hasLoadedStarterRef.current = true;
          enforceLayerOrder(canvas);
          fitToScreenRef.current?.();
          canvas.requestRenderAll();
          saveHistoryRef.current();
        }
      } catch (err) {
        console.warn('[CanvasWorkspace] Gagal memuat rangkaian awal:', err);
      }
    };

    void loadStarterArrangement();

    return () => {
      isCancelled = true;
    };
  }, [
    canvas,
    isCanvasAssetsReady,
    flowers,
    wrappings,
    artboardSize.width,
    artboardSize.height,
  ]);

  // Auto-Fit Artboard via ResizeObserver
  const { fitArtboardToViewport } = useResponsiveCanvas({
    canvas,
    containerRef,
    artboardWidth: artboardSize.width,
    artboardHeight: artboardSize.height,
    onZoomChange: syncZoomState,
  });

  useEffect(() => {
    fitToScreenRef.current = fitArtboardToViewport;
    setFitToScreenFn(fitArtboardToViewport);
  }, [fitArtboardToViewport, setFitToScreenFn]);

  // Desktop: Alt + Scroll Wheel Zoom (15% - 300%) & Spacebar / Middle-Click Pan
  useEffect(() => {
    if (!canvas) return;

    let isSpacePressed = false;
    let isDraggingPan = false;
    let lastPosX = 0;
    let lastPosY = 0;

    const isTypingInInput = (e: KeyboardEvent): boolean => {
      const target = e.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      const checkEl = (el: HTMLElement | null): boolean => {
        if (!el) return false;
        const tag = el.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          el.isContentEditable
        ) {
          return true;
        }
        return Boolean(
          el.closest?.('input, textarea, select, [contenteditable="true"]')
        );
      };
      return checkEl(target) || checkEl(activeEl);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        activeRoute !== 'bloomcraft' ||
        isPriceModalOpen ||
        Boolean(selectedKatalogProduct) ||
        isTypingInInput(e)
      ) {
        return;
      }

      if (e.code === 'Space' && !isSpacePressed) {
        e.preventDefault();
        isSpacePressed = true;
        setIsPanningMode(true);
        canvas.defaultCursor = 'grab';
        canvas.selection = false;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && isSpacePressed) {
        isSpacePressed = false;
        isDraggingPan = false;
        setIsPanningMode(false);
        canvas.defaultCursor = 'default';
      }
    };

    const handleMouseWheel = (opt: { e: WheelEvent }) => {
      const evt = opt.e;
      if (evt.altKey || evt.ctrlKey || evt.metaKey) {
        evt.preventDefault();
        evt.stopPropagation();

        let newZoom = canvas.getZoom() * Math.pow(0.999, evt.deltaY);
        newZoom = Math.min(Math.max(newZoom, 0.15), 3.0);

        canvas.zoomToPoint(new Point(evt.offsetX, evt.offsetY), newZoom);
        canvas.requestRenderAll();
        syncZoomState(Math.round(newZoom * 100));
      } else {
        evt.preventDefault();
        const vpt = canvas.viewportTransform;
        if (vpt) {
          vpt[4] -= evt.deltaX;
          vpt[5] -= evt.deltaY;
          canvas.requestRenderAll();
        }
      }
    };

    const handleMouseDown = (opt: { e: MouseEvent | TouchEvent }) => {
      if (!('clientX' in opt.e)) return;
      const evt = opt.e;
      if (isSpacePressed || evt.button === 1) {
        isDraggingPan = true;
        canvas.selection = false;
        canvas.defaultCursor = 'grabbing';
        lastPosX = evt.clientX;
        lastPosY = evt.clientY;
      }
    };

    const handleMouseMove = (opt: { e: MouseEvent | TouchEvent }) => {
      if (!isDraggingPan || !('clientX' in opt.e)) return;
      const evt = opt.e;
      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] += evt.clientX - lastPosX;
        vpt[5] += evt.clientY - lastPosY;
        canvas.requestRenderAll();
        lastPosX = evt.clientX;
        lastPosY = evt.clientY;
      }
    };

    const handleMouseUp = () => {
      if (isDraggingPan) {
        isDraggingPan = false;
        canvas.defaultCursor = isSpacePressed ? 'grab' : 'default';
      }
    };

    canvas.on('mouse:wheel', handleMouseWheel);
    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      canvas.off('mouse:wheel', handleMouseWheel);
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:up', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    canvas,
    syncZoomState,
    activeRoute,
    isPriceModalOpen,
    selectedKatalogProduct,
  ]);

  // Mobile Touch: Two-Finger Pinch-to-Zoom & Two-Finger Pan Viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!canvas || !container) return;

    let isTwoFingerGesture = false;
    let initialDistance = 0;
    let initialZoom = 1;
    let lastMidpoint = { x: 0, y: 0 };
    let savedActiveObj: ReturnType<typeof canvas.getActiveObject> | null = null;

    const getTouchDistance = (t1: Touch, t2: Touch) =>
      Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    const getTouchMidpoint = (t1: Touch, t2: Touch, rect: DOMRect) => ({
      x: (t1.clientX + t2.clientX) / 2 - rect.left,
      y: (t1.clientY + t2.clientY) / 2 - rect.top,
    });

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        isTwoFingerGesture = true;

        savedActiveObj = canvas.getActiveObject() || null;
        canvas.selection = false;
        if (savedActiveObj) {
          savedActiveObj.set({
            lockMovementX: true,
            lockMovementY: true,
            lockScalingX: true,
            lockScalingY: true,
            lockRotation: true,
          });
        }

        const rect = container.getBoundingClientRect();
        initialDistance = getTouchDistance(e.touches[0], e.touches[1]);
        initialZoom = canvas.getZoom();
        lastMidpoint = getTouchMidpoint(e.touches[0], e.touches[1], rect);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isTwoFingerGesture || e.touches.length !== 2) return;
      e.preventDefault();
      e.stopPropagation();

      const rect = container.getBoundingClientRect();
      const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
      const currentMidpoint = getTouchMidpoint(e.touches[0], e.touches[1], rect);

      if (initialDistance > 0) {
        const scaleFactor = currentDistance / initialDistance;
        const targetZoom = Math.min(Math.max(initialZoom * scaleFactor, 0.15), 3.0);

        canvas.zoomToPoint(new Point(currentMidpoint.x, currentMidpoint.y), targetZoom);
        syncZoomState(Math.round(targetZoom * 100));
      }

      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] += currentMidpoint.x - lastMidpoint.x;
        vpt[5] += currentMidpoint.y - lastMidpoint.y;
      }

      lastMidpoint = currentMidpoint;
      canvas.requestRenderAll();
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isTwoFingerGesture && e.touches.length < 2) {
        isTwoFingerGesture = false;

        if (savedActiveObj) {
          savedActiveObj.set({
            lockMovementX: false,
            lockMovementY: false,
            lockRotation: false,
          });
          applyObjectConstraints(savedActiveObj);
          savedActiveObj = null;
        }
        canvas.requestRenderAll();
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: false, capture: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    container.addEventListener('touchend', onTouchEnd, { passive: false, capture: true });

    return () => {
      container.removeEventListener('touchstart', onTouchStart, { capture: true });
      container.removeEventListener('touchmove', onTouchMove, { capture: true });
      container.removeEventListener('touchend', onTouchEnd, { capture: true });
    };
  }, [canvas, syncZoomState]);

  return (
    <div
      ref={containerRef}
      className={`kertas-kriya-meja relative flex-1 w-full h-full overflow-hidden touch-none select-none ${
        isPanningMode ? 'cursor-grab' : ''
      }`}
    >
      {/* Catatan kecil di pojok kiri atas meja kerja (menampilkan konteks AI jika diarahkan dari ChatBot) */}
      {builderPreferenceContext ? (
        <div className="flex items-center gap-2 absolute top-3 left-3 z-20 max-w-[calc(100%-9.5rem)] rounded-xl border border-[#c98b93] bg-[#fcf9f4] px-3 py-1.5 text-xs text-[#26221e] shadow-xs">
          <span className="h-2 w-2 rounded-full bg-[#5e735c] shrink-0" />
          <span className="truncate">
            {[
              builderPreferenceContext.productName
                ? `Referensi: ${builderPreferenceContext.productName}`
                : null,
              builderPreferenceContext.occasion
                ? `Acara: ${builderPreferenceContext.occasion}`
                : null,
              builderPreferenceContext.colorPalette
                ? `Warna: ${builderPreferenceContext.colorPalette}`
                : null,
              typeof builderPreferenceContext.maxBudget === 'number'
                ? `Budget: ${formatRupiah(builderPreferenceContext.maxBudget)}`
                : null,
            ]
              .filter(Boolean)
              .join(' | ') || 'Referensi dari Bloom AI'}
          </span>
          <button
            type="button"
            onClick={() => setBuilderPreferenceContext(null)}
            aria-label="Tutup catatan preferensi AI"
            className="text-[#5c5349] hover:text-[#26221e] shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="pointer-events-none hidden sm:flex items-center gap-2 absolute top-3 left-3 z-10 rounded-xl border border-[#cbbba7] bg-[#fcf9f4]/95 px-3 py-1.5 text-xs text-[#26221e] shadow-xs">
          <span className="h-2 w-2 rounded-full bg-[#c98b93]" />
          <span className="font-display font-semibold">Meja Rangkai</span>
          <span className="font-hand text-base text-[#5e735c] leading-none">
            contoh buket siap disesuaikan
          </span>
        </div>
      )}

      {/* Fabric.js Canvas Element (JANGAN pernah diberi pointer-events-none agar upper-canvas tidak ikut terkunci) */}
      <canvas ref={canvasElRef} className="block w-full h-full touch-none" />

      {/* Full Asset Preloading Gate: Blocking Loading / Error Overlay (di-unmount penuh saat isCanvasAssetsReady === true) */}
      {!isCanvasAssetsReady && (
        <div
          aria-live="polite"
          aria-busy={!assetsError}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#f7f1e7]/92 text-[#26221e] transition-opacity duration-300"
        >
          {assetsError ? (
            <div className="max-w-xs rounded-[14px] border border-[#c98b93] bg-[#fcf9f4] p-5 space-y-3 shadow-[3px_4px_0px_#e2d6c5]">
              <p className="text-xs sm:text-sm font-medium text-[#26221e] leading-relaxed">
                {assetsError}
              </p>
              <button
                type="button"
                onClick={reloadAssets}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] text-xs font-medium active:scale-95 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Coba lagi</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5 w-full max-w-[250px] rounded-[14px] border border-[#dfd5c7] bg-[#fcf9f4] p-4 shadow-[3px_4px_0px_#e2d6c5]">
              <Loader2 className="w-6 h-6 animate-spin text-[#5e735c]" />
              <p className="font-display text-sm font-semibold text-[#26221e]">
                Menyiapkan aset buket...
              </p>
              <div className="w-full h-2 rounded-full bg-[#ede3d5] overflow-hidden border border-[#dfd5c7]">
                <div
                  className="h-full rounded-full bg-[#5e735c] transition-all duration-200"
                  style={{
                    width: `${
                      canvasAssetsProgress.totalCount > 0
                        ? Math.max(
                            12,
                            Math.round(
                              (canvasAssetsProgress.loadedCount /
                                canvasAssetsProgress.totalCount) *
                                100
                            )
                          )
                        : 25
                    }%`,
                  }}
                />
              </div>
              <p className="text-xs text-[#5c5349] tabular-nums">
                {canvasAssetsProgress.totalCount > 0
                  ? `Memuat ${canvasAssetsProgress.loadedCount} dari ${canvasAssetsProgress.totalCount} aset...`
                  : 'Mengambil data koleksi dari server...'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Contextual Floating Quick Action Bar */}
      {isCanvasAssetsReady && <QuickActionBar />}

      {/* Viewport Zoom Controls */}
      <div
        className={`absolute top-3 right-3 tablet-landscape:top-auto tablet-landscape:bottom-3 tablet-landscape:right-3 z-10 flex items-center rounded-xl bg-[#fcf9f4]/95 border border-[#cbbba7] shadow-xs divide-x divide-[#e2d8c8] transition-opacity ${
          !isCanvasAssetsReady ? 'opacity-40 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setZoomLevel(zoom - 15)}
          aria-label="Zoom Out Viewport"
          className="w-8 h-8 rounded-l-xl flex items-center justify-center text-[#5c5349] hover:text-[#26221e] hover:bg-[#dfb3b8]/25 active:scale-95 transition cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitArtboardToViewport}
          title="Auto-Fit ke Layar"
          className="px-2.5 h-8 text-[11px] font-semibold text-[#26221e] hover:bg-[#efe6d8] flex items-center gap-1 tabular-nums cursor-pointer"
        >
          <span>{zoom}%</span>
          <Maximize2 className="w-3 h-3 text-[#5e735c]" />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel(zoom + 15)}
          aria-label="Zoom In Viewport"
          className="w-8 h-8 rounded-r-xl flex items-center justify-center text-[#5c5349] hover:text-[#26221e] hover:bg-[#dfb3b8]/25 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};