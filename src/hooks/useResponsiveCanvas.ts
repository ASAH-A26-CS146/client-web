import { useCallback, useEffect, useRef } from 'react';
import type { Canvas } from 'fabric';

interface UseResponsiveCanvasOptions {
  canvas: Canvas | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  artboardWidth: number;
  artboardHeight: number;
  onZoomChange: (zoom: number) => void;
}

export function useResponsiveCanvas({
  canvas,
  containerRef,
  artboardWidth,
  artboardHeight,
  onZoomChange,
}: UseResponsiveCanvasOptions) {
  const lastOrientationRef = useRef<string>('');

  const fitArtboardToViewport = useCallback(() => {
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const containerWidth = Math.max(rect.width, 240);
    const containerHeight = Math.max(rect.height, 200);

    canvas.setDimensions({
      width: containerWidth,
      height: containerHeight,
    });

    const isMobile = window.innerWidth < 768;
    const isCompactScreen = isMobile || window.innerHeight < 600;
    const paddingX = isMobile ? 4 : isCompactScreen ? 14 : 36;
    const paddingY = isMobile ? 2 : isCompactScreen ? 12 : 36;

    const availableWidth = Math.max(containerWidth - paddingX * 2, 120);
    const availableHeight = Math.max(containerHeight - paddingY * 2, 120);

    const scaleX = availableWidth / artboardWidth;
    const scaleY = availableHeight / artboardHeight;
    const scale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.15), 2.5);

    const offsetX = (containerWidth - artboardWidth * scale) / 2;
    const offsetY = (containerHeight - artboardHeight * scale) / 2;

    canvas.setViewportTransform([scale, 0, 0, scale, offsetX, offsetY]);
    canvas.requestRenderAll();
    onZoomChange(Math.round(scale * 100));
  }, [canvas, containerRef, artboardWidth, artboardHeight, onZoomChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!canvas || !container) return;

    fitArtboardToViewport();

    let rafId: number | null = null;
    const scheduleFit = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitArtboardToViewport();
      });
    };

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) continue;
        scheduleFit();
      }
    });

    observer.observe(container);

    const handleRotationOrResize = () => {
      const currentOrientation =
        window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
      if (lastOrientationRef.current !== currentOrientation) {
        lastOrientationRef.current = currentOrientation;
        // Re-calculate both immediately in rAF and after mobile/iPadOS layout transition settles
        scheduleFit();
        setTimeout(scheduleFit, 140);
      } else {
        scheduleFit();
      }
    };

    window.addEventListener('orientationchange', handleRotationOrResize);
    window.addEventListener('resize', handleRotationOrResize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('orientationchange', handleRotationOrResize);
      window.removeEventListener('resize', handleRotationOrResize);
    };
  }, [canvas, containerRef, fitArtboardToViewport]);

  return {
    fitArtboardToViewport,
  };
}
