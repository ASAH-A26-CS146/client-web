import {
  type Canvas,
  FabricImage,
  type FabricObject,
  FabricObject as FabricObjectClass,
} from 'fabric';
import type { CatalogCategory, WrappingRole } from '../types/canvas.types';
import { getPreloadedImage } from './assetPreloader';

/**
 * Memuat gambar eksternal (AWS S3 / CDN) ke FabricImage dengan aman:
 * 0. Jika sudah di-preload oleh `assetPreloader.ts`, langsung buat `new FabricImage(preloadedEl)` secara instan.
 * 1. Jika belum ada di cache preload, muat dengan `{ crossOrigin: 'anonymous' }` agar `canvas.toDataURL()` bebas Tainted Canvas.
 * 2. Jika gagal akibat cache browser non-CORS (`immutable` cache poisoning), coba ulang dengan `?_cors=1` + `{ crossOrigin: 'anonymous' }`.
 * 3. Fallback terakhir memuat tanpa `crossOrigin` agar gambar tetap tampil di kanvas.
 */
export async function loadFabricImageSafe(url: string): Promise<FabricImage> {
  const preloaded = getPreloadedImage(url);
  if (preloaded && preloaded.complete && preloaded.naturalWidth > 0) {
    return new FabricImage(preloaded);
  }

  try {
    return await FabricImage.fromURL(url, { crossOrigin: 'anonymous' });
  } catch {
    const separator = url.includes('?') ? '&' : '?';
    const corsRetryUrl = `${url}${separator}_cors=1`;
    try {
      return await FabricImage.fromURL(corsRetryUrl, {
        crossOrigin: 'anonymous',
      });
    } catch {
      return await FabricImage.fromURL(url);
    }
  }
}

/**
 * Menormalisasi nilai opasitas lapisan depan wrapping (`frontLayerOpacity` dari GET /assets/wrappings).
 * Nilai valid di-clamp ketat ke rentang [0, 1]; jika undefined/null/NaN gunakan fallback 1.
 */
export function resolveFrontLayerOpacity(rawOpacity?: number | null): number {
  if (typeof rawOpacity === 'number' && Number.isFinite(rawOpacity)) {
    return Math.min(1, Math.max(0, rawOpacity));
  }
  return 1;
}

export const CUSTOM_SERIALIZED_PROPS = [
  'id',
  'name',
  'assetName',
  'fileName',
  'assetId',
  'assetCategory',
  'category',
  'wrappingRole',
  'wrappingGroupId',
  'wrappingId',
  'wrappingName',
  'frontLayerOpacity',
  'opacity',
  'unitPrice',
  'basePrice',
  'isArtboard',
  'selectable',
  'evented',
  'lockedScale',
  'targetMaxDimension',
  'lockScalingX',
  'lockScalingY',
  'lockUniScaling',
  'lockSkewingX',
  'lockSkewingY',
  'hasBorders',
  'hasControls',
  'perPixelTargetFind',
  'targetFindTolerance',
  'hoverCursor',
];

// Register custom properties with Fabric.js v6 so canvas.toJSON() includes them automatically
if (!FabricObjectClass.customProperties) {
  FabricObjectClass.customProperties = [...CUSTOM_SERIALIZED_PROPS];
} else {
  CUSTOM_SERIALIZED_PROPS.forEach((prop) => {
    if (!FabricObjectClass.customProperties.includes(prop)) {
      FabricObjectClass.customProperties.push(prop);
    }
  });
}

export interface CustomFabricMeta {
  id?: string;
  name?: string;
  assetName?: string;
  fileName?: string;
  assetId?: string;
  assetCategory?: CatalogCategory;
  category?: CatalogCategory;
  wrappingRole?: WrappingRole;
  wrappingGroupId?: string;
  wrappingId?: string;
  wrappingName?: string;
  frontLayerOpacity?: number;
  unitPrice?: number;
  basePrice?: number;
  isArtboard?: boolean;
  lockedScale?: number;
  targetMaxDimension?: number;
}

export function getObjectMeta(obj: FabricObject): CustomFabricMeta {
  return obj as unknown as CustomFabricMeta;
}

export function isWrappingObject(obj: FabricObject | null | undefined): boolean {
  if (!obj) return false;
  const meta = getObjectMeta(obj);
  return (
    meta.assetCategory === 'wrapping' ||
    meta.category === 'wrapping' ||
    meta.wrappingRole === 'wrapping-front' ||
    meta.wrappingRole === 'wrapping-back'
  );
}

/**
 * Computes the normalized initial scale for an image of arbitrary native resolution
 * so its largest side matches `targetMaxDimension` on the artboard.
 */
export function computeNormalizedScale(
  obj: FabricObject,
  targetMaxDimension = 165
): number {
  const nativeW = obj.width || 200;
  const nativeH = obj.height || 200;
  const maxNativeSide = Math.max(nativeW, nativeH, 1);
  return Number((targetMaxDimension / maxNativeSide).toFixed(4));
}

/**
 * Applies strict manipulation rules depending on category:
 * - Bunga: STRICT NO-SCALE (lockScalingX/Y = true, only mtr rotation handle visible).
 * - Wrapping: UNLOCKED UNIFORM SCALE (corner resize handles tl/tr/bl/br + mtr visible, side handles hidden).
 * - Wrapping Front (`Depan.png`): `perPixelTargetFind: true` so transparent upper area passes clicks through to flowers.
 */
export function applyObjectConstraints(obj: FabricObject, targetMaxDimension?: number) {
  const meta = getObjectMeta(obj);

  if (meta.isArtboard) {
    obj.set({
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
      hoverCursor: 'default',
    });
    return;
  }

  const isCoarsePointer =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  // Category: Wrapping (Unlocked Uniform Scale + Linked Pair)
  if (isWrappingObject(obj)) {
    if (targetMaxDimension && (!obj.scaleX || obj.scaleX === 1)) {
      const initialScale = computeNormalizedScale(obj, targetMaxDimension);
      obj.set({
        scaleX: initialScale,
        scaleY: initialScale,
      });
    }

    const isFrontWrapping = meta.wrappingRole === 'wrapping-front';
    const resolvedFrontOpacity = resolveFrontLayerOpacity(meta.frontLayerOpacity);
    const isFrontInteractable = resolvedFrontOpacity > 0;

    obj.set({
      opacity: isFrontWrapping ? resolvedFrontOpacity : 1,
      selectable: isFrontWrapping ? isFrontInteractable : true,
      evented: isFrontWrapping ? isFrontInteractable : true,
      lockMovementX: false,
      lockMovementY: false,
      lockScalingX: false,
      lockScalingY: false,
      lockUniScaling: true,
      lockSkewingX: true,
      lockSkewingY: true,
      hasBorders: true,
      hasControls: true,
      perPixelTargetFind: isFrontWrapping,
      targetFindTolerance: 4,
      transparentCorners: false,
      cornerColor: '#4F46E5',
      cornerStrokeColor: '#FFFFFF',
      borderColor: '#4F46E5',
      cornerSize: isCoarsePointer ? 24 : 16,
      touchCornerSize: 32,
      padding: 6,
      cornerStyle: 'circle',
      borderScaleFactor: 2,
      centeredRotation: true,
      centeredScaling: true,
    });

    obj.setControlsVisibility({
      tl: true,
      tr: true,
      bl: true,
      br: true,
      ml: false,
      mt: false,
      mr: false,
      mb: false,
      mtr: true,
    });

    if (obj.controls && obj.controls.mtr) {
      obj.controls.mtr.offsetY = isCoarsePointer ? -36 : -28;
    }
    return;
  }

  // Category: Bunga -> STRICT NO-SCALE POLICY
  if (targetMaxDimension && typeof meta.lockedScale !== 'number') {
    meta.targetMaxDimension = targetMaxDimension;
    meta.lockedScale = computeNormalizedScale(obj, targetMaxDimension);
  } else if (typeof meta.lockedScale !== 'number') {
    const fallbackMax =
      typeof meta.targetMaxDimension === 'number' ? meta.targetMaxDimension : 165;
    meta.lockedScale = computeNormalizedScale(obj, fallbackMax);
  }

  const lockedScale = meta.lockedScale;

  obj.set({
    scaleX: lockedScale,
    scaleY: lockedScale,
    selectable: true,
    evented: true,
    lockMovementX: false,
    lockMovementY: false,
    lockScalingX: true,
    lockScalingY: true,
    lockUniScaling: true,
    lockSkewingX: true,
    lockSkewingY: true,
    hasBorders: true,
    hasControls: true,
    perPixelTargetFind: false,
    transparentCorners: false,
    cornerColor: '#6366F1',
    cornerStrokeColor: '#FFFFFF',
    borderColor: '#6366F1',
    cornerSize: isCoarsePointer ? 24 : 16,
    touchCornerSize: 32,
    padding: 6,
    cornerStyle: 'circle',
    borderScaleFactor: 2,
    centeredRotation: true,
  });

  // Hide all corner & side resize handles; show ONLY rotation handle (mtr)
  obj.setControlsVisibility({
    tl: false,
    tr: false,
    bl: false,
    br: false,
    ml: false,
    mt: false,
    mr: false,
    mb: false,
    mtr: true,
  });

  if (obj.controls && obj.controls.mtr) {
    obj.controls.mtr.offsetY = isCoarsePointer ? -36 : -28;
  }
}

/**
 * Finds the linked partner of a Wrapping layer (`wrapping-front` <-> `wrapping-back`)
 * and copies exact position, uniform scale, angle, and flipX with 0px/0deg tolerance.
 */
export function syncWrappingPartner(canvas: Canvas, sourceObj: FabricObject) {
  if (!isWrappingObject(sourceObj)) return;

  const sourceMeta = getObjectMeta(sourceObj);
  const groupId = sourceMeta.wrappingGroupId;
  const sourceRole = sourceMeta.wrappingRole;

  const uniformScale = sourceObj.scaleX || sourceObj.scaleY || 1;
  if (sourceObj.scaleX !== uniformScale || sourceObj.scaleY !== uniformScale) {
    sourceObj.set({
      scaleX: uniformScale,
      scaleY: uniformScale,
    });
  }

  const objects = canvas.getObjects();
  objects.forEach((candidate) => {
    if (candidate === sourceObj || !isWrappingObject(candidate)) return;
    const candMeta = getObjectMeta(candidate);
    const isPartnerByGroup = groupId && candMeta.wrappingGroupId === groupId;
    const isPartnerByRole =
      sourceRole && candMeta.wrappingRole && candMeta.wrappingRole !== sourceRole;

    if (isPartnerByGroup || isPartnerByRole) {
      const isCandidateFront = candMeta.wrappingRole === 'wrapping-front';
      candidate.set({
        left: sourceObj.left,
        top: sourceObj.top,
        scaleX: uniformScale,
        scaleY: uniformScale,
        angle: sourceObj.angle,
        flipX: sourceObj.flipX,
        flipY: sourceObj.flipY,
        originX: 'center',
        originY: 'center',
        opacity: isCandidateFront
          ? resolveFrontLayerOpacity(candMeta.frontLayerOpacity)
          : 1,
      });
      candidate.setCoords();
    }
  });

  canvas.requestRenderAll();
}

/**
 * Enforces the Wrapping Sandwich Z-Index order on the canvas:
 * - Index 0: Artboard background surface (`isArtboard: true`)
 * - Lowest user layer (immediately above Artboard): `Belakang.png` (`wrappingRole: 'wrapping-back'`)
 * - Middle layers: All `Bunga` objects
 * - Highest layer (`objects.length - 1`): `Depan.png` (`wrappingRole: 'wrapping-front'`)
 */
export function enforceLayerOrder(canvas: Canvas) {
  const objects = canvas.getObjects();
  if (objects.length <= 1) return;

  const artboard = objects.find((o) => getObjectMeta(o).isArtboard);
  const backWrappings = objects.filter(
    (o) => getObjectMeta(o).wrappingRole === 'wrapping-back'
  );
  const frontWrappings = objects.filter(
    (o) => getObjectMeta(o).wrappingRole === 'wrapping-front'
  );

  // 1. Keep artboard at absolute bottom (index 0)
  if (artboard && canvas.getObjects().indexOf(artboard) !== 0) {
    canvas.sendObjectToBack(artboard);
  }

  // 2. Place wrapping-back immediately above artboard (behind all flowers)
  backWrappings.forEach((backObj, idx) => {
    const targetIdx = artboard ? 1 + idx : idx;
    if (canvas.getObjects().indexOf(backObj) !== targetIdx) {
      canvas.moveObjectTo(backObj, targetIdx);
      backObj.setCoords();
    }
  });

  // 3. Place wrapping-front at the absolute top of the canvas (in front of all flowers)
  frontWrappings.forEach((frontObj) => {
    const currentObjects = canvas.getObjects();
    if (currentObjects.indexOf(frontObj) !== currentObjects.length - 1) {
      canvas.bringObjectToFront(frontObj);
      frontObj.setCoords();
    }
  });
}
