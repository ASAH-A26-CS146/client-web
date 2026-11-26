import { useCallback, useEffect, useRef, useState } from 'react';
import type { Canvas, FabricObject } from 'fabric';
import {
  applyObjectConstraints,
  enforceLayerOrder,
  getObjectMeta,
  syncWrappingPartner,
} from '../utils/canvasLayerManager';

export { applyObjectConstraints } from '../utils/canvasLayerManager';

interface UseCanvasHistoryParams {
  canvas: Canvas | null;
  isEnabled?: boolean;
  onAfterRestore?: (artboard: FabricObject | null) => void;
}

export function useCanvasHistory({
  canvas,
  isEnabled = true,
  onAfterRestore,
}: UseCanvasHistoryParams) {
  const canvasRef = useRef<Canvas | null>(null);
  canvasRef.current = canvas;

  const onAfterRestoreRef = useRef(onAfterRestore);
  onAfterRestoreRef.current = onAfterRestore;

  const historyRef = useRef<string[]>([]);
  const currentIndexRef = useRef<number>(-1);
  const isHistoryProcessingRef = useRef<boolean>(false);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(currentIndexRef.current > 0);
    setCanRedo(currentIndexRef.current < historyRef.current.length - 1);
  }, []);

  // Stable saveHistory reference that never triggers useEffect re-runs
  const saveHistory = useCallback(() => {
    const currentCanvas = canvasRef.current;
    if (!currentCanvas || isHistoryProcessingRef.current) return;

    const jsonObj = currentCanvas.toJSON();
    const serialized = JSON.stringify(jsonObj);

    if (
      currentIndexRef.current >= 0 &&
      historyRef.current[currentIndexRef.current] === serialized
    ) {
      return;
    }

    const nextHistory = historyRef.current.slice(0, currentIndexRef.current + 1);
    nextHistory.push(serialized);

    if (nextHistory.length > 35) {
      nextHistory.shift();
    }

    historyRef.current = nextHistory;
    currentIndexRef.current = nextHistory.length - 1;
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const restoreSnapshot = useCallback(
    async (targetIndex: number) => {
      const currentCanvas = canvasRef.current;
      if (
        !currentCanvas ||
        targetIndex < 0 ||
        targetIndex >= historyRef.current.length
      ) {
        return;
      }

      isHistoryProcessingRef.current = true;
      try {
        const snapshot = historyRef.current[targetIndex];
        await currentCanvas.loadFromJSON(JSON.parse(snapshot));

        let restoredArtboard: FabricObject | null = null;
        let frontWrappingObj: FabricObject | null = null;

        currentCanvas.getObjects().forEach((obj) => {
          applyObjectConstraints(obj);
          const meta = getObjectMeta(obj);
          if (meta.isArtboard) {
            restoredArtboard = obj;
          }
          if (meta.wrappingRole === 'wrapping-front') {
            frontWrappingObj = obj;
          }
        });

        if (frontWrappingObj) {
          syncWrappingPartner(currentCanvas, frontWrappingObj);
        }
        enforceLayerOrder(currentCanvas);

        currentCanvas.discardActiveObject();
        currentCanvas.requestRenderAll();
        currentIndexRef.current = targetIndex;
        syncHistoryFlags();
        onAfterRestoreRef.current?.(restoredArtboard);
      } finally {
        isHistoryProcessingRef.current = false;
      }
    },
    [syncHistoryFlags]
  );

  const undo = useCallback(() => {
    if (currentIndexRef.current > 0 && !isHistoryProcessingRef.current) {
      void restoreSnapshot(currentIndexRef.current - 1);
    }
  }, [restoreSnapshot]);

  const redo = useCallback(() => {
    if (
      currentIndexRef.current < historyRef.current.length - 1 &&
      !isHistoryProcessingRef.current
    ) {
      void restoreSnapshot(currentIndexRef.current + 1);
    }
  }, [restoreSnapshot]);

  // Keyboard shortcuts for Undo / Redo on Desktop (only when canvas route is active and not typing in an input)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isEnabled) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, isEnabled]);

  return {
    canUndo,
    canRedo,
    undo,
    redo,
    saveHistory,
    isHistoryProcessingRef,
  };
}
