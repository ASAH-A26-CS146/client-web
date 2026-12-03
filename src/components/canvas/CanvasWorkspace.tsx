import React, { useEffect, useRef, useState } from 'react';
import { Canvas, Point, Rect, Shadow } from 'fabric';
import { Loader2, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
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
  } = useCanvasContext();

  const saveHistoryRef = useRef(saveHistory);
  saveHistoryRef.current = saveHistory;

  const [isPanningMode, setIsPanningMode] = useState(false);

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

    // Main 1:1 Artboard Surface (540x540)
    const artboard = new Rect({
      left: 0,
      top: 0,
      width: 540,
      height: 540,
      rx: 8,
      ry: 8,
      fill: '#FFFDF9',
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
      hoverCursor: 'default',
      shadow: new Shadow({
        color: 'rgba(15, 23, 42, 0.09)',
        blur: 28,
        offsetX: 0,
        offsetY: 10,
      }),
    });
    Object.assign(artboard, {
      id: 'bloomcraft-artboard',
      name: 'Artboard',
      isArtboard: true,
    });

    fabricCanvas.add(artboard);
    fabricCanvas.requestRenderAll();

    setArtboardRef(artboard);
    setCanvas(fabricCanvas);

    return () => {
      hasLoadedStarterRef.current = false;
      setCanvas(null);
      setArtboardRef(null);
      void fabricCanvas.dispose();
    };
  }, [setCanvas, setArtboardRef]);

  // Load initial bouquet arrangement once Full Asset Preloading Gate completes (isCanvasAssetsReady === true)
  useEffect(() => {
    if (
      !canvas ||
      !isCanvasAssetsReady ||
      hasLoadedStarterRef.current ||
      (flowers.length === 0 && wrappings.length === 0)
    ) {
      return;
    }

    let isCancelled = false;

    const loadStarterArrangement = async () => {
      try {
        // 1. Load Wrapping Pair (backImageUrl + frontImageUrl) with safe CORS loader
        const firstWrap = wrappings[0];
        if (firstWrap && !isCancelled) {
          try {
            const [backImg, frontImg] = await Promise.all([
              loadFabricImageSafe(firstWrap.backImageUrl),
              loadFabricImageSafe(firstWrap.frontImageUrl),
            ]);
            if (isCancelled) return;

            const wrapTargetDim = firstWrap.defaultHeightPx ?? 360;
            const sharedScale = computeNormalizedScale(frontImg, wrapTargetDim);
            const groupId = `starter-wrap-${firstWrap.id}`;
            const resolvedFrontOpacity = resolveFrontLayerOpacity(
              firstWrap.frontLayerOpacity
            );
            const commonWrapTransform = {
              left: 270,
              top: 295,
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
              basePrice: firstWrap.basePrice,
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
              basePrice: firstWrap.basePrice,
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
              { asset: flowers[0], x: 270, y: 225, angle: 0 },
              { asset: flowers[1], x: 215, y: 250, angle: -14 },
              { asset: flowers[2], x: 325, y: 250, angle: 14 },
            ]
            : flowers.length === 2
              ? [
                { asset: flowers[0], x: 240, y: 235, angle: -10 },
                { asset: flowers[1], x: 300, y: 235, angle: 10 },
              ]
              : flowers.length === 1
                ? [{ asset: flowers[0], x: 270, y: 230, angle: 0 }]
                : [];

        for (const item of flowerPositions) {
          if (!item.asset || isCancelled) continue;
          try {
            const img = await loadFabricImageSafe(item.asset.imageUrl);
            if (isCancelled) return;

            const flowerTargetDim = item.asset.defaultHeightPx ?? 150;

            img.set({
              left: item.x,
              top: item.y,
              originX: 'center',
              originY: 'center',
              angle: item.angle,
            });

            const starterFlowerId = `starter-${item.asset.id}-${Math.random().toString(36).slice(2, 6)}`;
            Object.assign(img, {
              id: starterFlowerId,
              layerId: starterFlowerId,
              name: item.asset.name,
              assetName: item.asset.name,
              fileName: item.asset.fileName,
              assetId: item.asset.id,
              unitPrice: item.asset.unitPrice,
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
              `[CanvasWorkspace] Gagal memuat bunga awal "${item.asset.name}":`,
              flowerErr
            );
          }
        }

        // 3. Enforce Z-Index Sandwich Order (Belakang at bottom, Bunga in middle, Depan on top)
        if (!isCancelled) {
          hasLoadedStarterRef.current = true;
          enforceLayerOrder(canvas);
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
  }, [canvas, isCanvasAssetsReady, flowers, wrappings]);

  // Auto-Fit Artboard via ResizeObserver
  const { fitArtboardToViewport } = useResponsiveCanvas({
    canvas,
    containerRef,
    artboardWidth: artboardSize.width,
    artboardHeight: artboardSize.height,
    onZoomChange: syncZoomState,
  });

  useEffect(() => {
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
      // Never intercept Spacebar when outside BloomCraft canvas, when a modal is open, or inside any text input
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
      className={`relative flex-1 w-full h-full bg-transparent overflow-hidden touch-none select-none ${isPanningMode ? 'cursor-grab' : ''
        }`}
    >
      {/* Subtle botanical studio dot pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45 dark:opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#94A3B8 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Fabric.js Canvas Element (JANGAN pernah diberi pointer-events-none agar upper-canvas tidak ikut terkunci) */}
      <canvas ref={canvasElRef} className="block w-full h-full touch-none" />

      {/* Full Asset Preloading Gate: Blocking Loading / Error Overlay (di-unmount penuh saat isCanvasAssetsReady === true) */}
      {!isCanvasAssetsReady && (
        <div
          aria-live="polite"
          aria-busy={!assetsError}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-background/85 backdrop-blur-xs text-foreground transition-opacity duration-300"
        >
          {assetsError ? (
            <div className="max-w-xs rounded-lg border border-destructive/30 bg-destructive/10 p-5 space-y-3">
              <p className="text-xs sm:text-sm font-medium text-foreground leading-relaxed">
                {assetsError}
              </p>
              <button
                type="button"
                onClick={reloadAssets}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-card hover:bg-accent text-foreground border border-border text-xs font-medium active:scale-95 transition"
              >
                <RotateCcw className="w-3.5 h-3.5 text-destructive shrink-0" />
                <span>Coba lagi</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5 w-full max-w-[240px]">
              <Loader2 className="w-6 h-6 animate-spin text-[#ec4899] dark:text-[#f472b6]" />
              <p className="text-sm font-medium text-foreground">
                Menyiapkan aset buket...
              </p>
              <div className="w-full h-1.5 rounded-md bg-muted overflow-hidden">
                <div
                  className="h-full rounded-md bg-gradient-to-r from-[#ec4899] to-[#7c3aed] dark:from-[#f472b6] dark:to-[#9b6bff] transition-all duration-200"
                  style={{
                    width: `${canvasAssetsProgress.totalCount > 0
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
              <p className="text-xs text-muted-foreground tabular-nums">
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
        className={`absolute top-2.5 right-2.5 tablet-landscape:top-auto tablet-landscape:bottom-3 tablet-landscape:right-3 z-10 flex items-center gap-0.5 bg-card/95 backdrop-blur-md border border-border rounded-md shadow-xs p-0.5 transition-opacity ${!isCanvasAssetsReady ? 'opacity-40 pointer-events-none' : 'opacity-100'
          }`}
      >
        <button
          type="button"
          onClick={() => setZoomLevel(zoom - 15)}
          aria-label="Zoom Out Viewport"
          className="w-8 h-8 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitArtboardToViewport}
          title="Auto-Fit ke Layar"
          className="px-2 h-8 rounded-[4px] text-[11px] font-semibold text-foreground hover:bg-accent flex items-center gap-1 tabular-nums"
        >
          <span>{zoom}%</span>
          <Maximize2 className="w-3 h-3 text-muted-foreground" />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel(zoom + 15)}
          aria-label="Zoom In Viewport"
          className="w-8 h-8 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
