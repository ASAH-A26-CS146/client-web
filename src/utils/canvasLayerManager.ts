import {
  type Canvas,
  FabricImage,
  type FabricObject,
  FabricObject as FabricObjectClass,
} from 'fabric';
import type {
  CanvasLayerRole,
  CanvasLayerSummary,
  CatalogCategory,
  WrappingRole,
} from '../types/canvas.types';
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
  'layerRole',
  'layerId',
  'isLocked',
  'frontLayerOpacity',
  'opacity',
  'visible',
  'unitPrice',
  'basePrice',
  'isArtboard',
  'selectable',
  'evented',
  'lockedScale',
  'targetMaxDimension',
  'lockMovementX',
  'lockMovementY',
  'lockRotation',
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
  layerRole?: CanvasLayerRole;
  layerId?: string;
  isLocked?: boolean;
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
    meta.layerRole === 'wrapping-front' ||
    meta.layerRole === 'wrapping-back' ||
    meta.wrappingRole === 'wrapping-front' ||
    meta.wrappingRole === 'wrapping-back'
  );
}

export function isFillerObject(obj: FabricObject | null | undefined): boolean {
  if (!obj) return false;
  const meta = getObjectMeta(obj);
  return (
    meta.layerRole === 'filler' ||
    meta.assetCategory === 'fillers' ||
    meta.category === 'fillers'
  );
}

export function isOtherObject(obj: FabricObject | null | undefined): boolean {
  if (!obj) return false;
  const meta = getObjectMeta(obj);
  return (
    meta.layerRole === 'other' ||
    meta.assetCategory === 'others' ||
    meta.category === 'others'
  );
}

export function getLayerRole(obj: FabricObject): CanvasLayerRole {
  const meta = getObjectMeta(obj);
  if (meta.layerRole) return meta.layerRole;
  if (meta.wrappingRole === 'wrapping-front') return 'wrapping-front';
  if (meta.wrappingRole === 'wrapping-back') return 'wrapping-back';
  if (isOtherObject(obj)) return 'other';
  if (isFillerObject(obj)) return 'filler';
  return 'flower';
}

export function getObjectCategory(obj: FabricObject): CatalogCategory {
  if (isWrappingObject(obj)) return 'wrapping';
  if (isOtherObject(obj)) return 'others';
  if (isFillerObject(obj)) return 'fillers';
  return 'bunga';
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
  const isLocked = Boolean(meta.isLocked);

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
      lockMovementX: isLocked,
      lockMovementY: isLocked,
      lockRotation: isLocked,
      lockScalingX: isLocked,
      lockScalingY: isLocked,
      lockUniScaling: true,
      lockSkewingX: true,
      lockSkewingY: true,
      hasBorders: true,
      hasControls: !isLocked,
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

  // Category: Others (Pita & Aksesoris - Top-Locked above Wrapping, Uniform Scale Allowed)
  if (isOtherObject(obj)) {
    if (targetMaxDimension && (!obj.scaleX || obj.scaleX === 1)) {
      const initialScale = computeNormalizedScale(obj, targetMaxDimension);
      obj.set({
        scaleX: initialScale,
        scaleY: initialScale,
      });
    }

    obj.set({
      selectable: true,
      evented: true,
      lockMovementX: isLocked,
      lockMovementY: isLocked,
      lockRotation: isLocked,
      lockScalingX: isLocked,
      lockScalingY: isLocked,
      lockUniScaling: true,
      lockSkewingX: true,
      lockSkewingY: true,
      hasBorders: true,
      hasControls: !isLocked,
      perPixelTargetFind: false,
      transparentCorners: false,
      cornerColor: '#ec4899',
      cornerStrokeColor: '#FFFFFF',
      borderColor: '#ec4899',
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

  // Category: Bunga & Fillers -> STRICT NO-SCALE POLICY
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
    lockMovementX: isLocked,
    lockMovementY: isLocked,
    lockRotation: isLocked,
    lockScalingX: true,
    lockScalingY: true,
    lockUniScaling: true,
    lockSkewingX: true,
    lockSkewingY: true,
    hasBorders: true,
    hasControls: !isLocked,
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
 * Enforces the strict BloomCraft Layer Stack Z-Index order (bottom to top):
 * 1. Index 0: Artboard background surface (`isArtboard: true`)
 * 2. Lowest user layer: `wrapping-back`
 * 3. Middle zone: All `flower` & `filler` objects (relative order preserved)
 * 4. Front wrapping layer: `wrapping-front`
 * 5. Top-Locked zone (absolute top): All `other` objects (ribbons & accessories, always above wrapping-front)
 */
export function enforceLayerOrder(canvas: Canvas) {
  const objects = canvas.getObjects();
  if (objects.length <= 1) return;

  const artboards = objects.filter((o) => getObjectMeta(o).isArtboard);
  const backWrappings = objects.filter(
    (o) => !getObjectMeta(o).isArtboard && getObjectMeta(o).wrappingRole === 'wrapping-back'
  );
  const middleItems = objects.filter(
    (o) => !getObjectMeta(o).isArtboard && !isWrappingObject(o) && !isOtherObject(o)
  );
  const frontWrappings = objects.filter(
    (o) => !getObjectMeta(o).isArtboard && getObjectMeta(o).wrappingRole === 'wrapping-front'
  );
  const otherItems = objects.filter(
    (o) => !getObjectMeta(o).isArtboard && isOtherObject(o)
  );

  const desiredOrder = [
    ...artboards,
    ...backWrappings,
    ...middleItems,
    ...frontWrappings,
    ...otherItems,
  ];

  desiredOrder.forEach((obj, targetIdx) => {
    if (canvas.getObjects().indexOf(obj) !== targetIdx) {
      canvas.moveObjectTo(obj, targetIdx);
      obj.setCoords();
    }
  });
}

export const enforceLayerStack = enforceLayerOrder;

/**
 * Moves a target object one step up or down strictly inside its allowed Z-index zone:
 * - Middle zone (`flower` / `filler`): clamped above `wrapping-back` and below `wrapping-front`.
 * - Top zone (`other`): clamped strictly above `wrapping-front`.
 * - `wrapping`: locked to its sandwich positions.
 */
export function moveObjectInZone(
  canvas: Canvas,
  targetObj: FabricObject,
  direction: 'up' | 'down'
): boolean {
  if (getObjectMeta(targetObj).isArtboard || isWrappingObject(targetObj)) {
    return false;
  }

  enforceLayerOrder(canvas);
  const objects = canvas.getObjects();
  const isTargetOther = isOtherObject(targetObj);

  const zoneObjects = objects.filter((obj) => {
    if (getObjectMeta(obj).isArtboard || isWrappingObject(obj)) return false;
    return isTargetOther ? isOtherObject(obj) : !isOtherObject(obj);
  });

  const zoneIdx = zoneObjects.indexOf(targetObj);
  if (zoneIdx === -1) return false;

  if (direction === 'up') {
    if (zoneIdx >= zoneObjects.length - 1) return false;
    const neighbor = zoneObjects[zoneIdx + 1];
    const neighborCanvasIdx = objects.indexOf(neighbor);
    canvas.moveObjectTo(targetObj, neighborCanvasIdx);
  } else {
    if (zoneIdx <= 0) return false;
    const neighbor = zoneObjects[zoneIdx - 1];
    const neighborCanvasIdx = objects.indexOf(neighbor);
    canvas.moveObjectTo(targetObj, neighborCanvasIdx);
  }

  enforceLayerOrder(canvas);
  targetObj.setCoords();
  canvas.requestRenderAll();
  return true;
}

/**
 * Builds visual top-to-bottom layer summaries for `LayerManagerPanel.tsx`.
 * Merges linked `wrapping-front` and `wrapping-back` into a single user-friendly Wrapping row.
 */
export function buildLayerSummaries(
  canvas: Canvas | null,
  activeObject: FabricObject | null
): CanvasLayerSummary[] {
  if (!canvas) return [];

  const objects = canvas
    .getObjects()
    .filter((obj) => !getObjectMeta(obj).isArtboard);

  const middleZone = objects.filter(
    (obj) => !isWrappingObject(obj) && !isOtherObject(obj)
  );
  const otherZone = objects.filter((obj) => isOtherObject(obj));

  const summaries: CanvasLayerSummary[] = [];
  const seenWrappingGroups = new Set<string>();
  const activeMeta = activeObject ? getObjectMeta(activeObject) : null;
  const activeGroupId = activeMeta?.wrappingGroupId;

  // Iterate top-to-bottom so the highest visual layer appears at the top of the panel
  for (let i = objects.length - 1; i >= 0; i -= 1) {
    const obj = objects[i];
    const meta = getObjectMeta(obj);

    if (isWrappingObject(obj)) {
      const groupKey = meta.wrappingGroupId || meta.wrappingId || meta.id || 'wrapping';
      if (seenWrappingGroups.has(groupKey)) continue;
      seenWrappingGroups.add(groupKey);

      const isSelected = Boolean(
        activeObject &&
          isWrappingObject(activeObject) &&
          (!activeGroupId || activeGroupId === groupKey)
      );

      summaries.push({
        id: groupKey,
        name: meta.wrappingName || meta.assetName || meta.name || 'Wrapping',
        role: 'wrapping-front',
        category: 'wrapping',
        visible: obj.visible !== false,
        isLocked: Boolean(meta.isLocked),
        isTopLocked: false,
        canMoveUp: false,
        canMoveDown: false,
        isSelected,
      });
      continue;
    }

    const role = getLayerRole(obj);
    const isOther = role === 'other';
    const zone = isOther ? otherZone : middleZone;
    const zoneIdx = zone.indexOf(obj);
    const layerId = meta.layerId || meta.id || `layer-${i}`;

    summaries.push({
      id: layerId,
      name:
        meta.assetName ||
        meta.name ||
        (isOther ? 'Aksesoris' : role === 'filler' ? 'Filler' : 'Bunga'),
      role,
      category: getObjectCategory(obj),
      visible: obj.visible !== false,
      isLocked: Boolean(meta.isLocked),
      isTopLocked: isOther,
      canMoveUp: zoneIdx !== -1 && zoneIdx < zone.length - 1,
      canMoveDown: zoneIdx > 0,
      isSelected: activeObject === obj,
    });
  }

  return summaries;
}
