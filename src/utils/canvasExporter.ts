import type { Canvas } from 'fabric';
import QRCode from 'qrcode';
import { env } from '../config/env';
import {
  enforceLayerStack,
  getObjectMeta,
  resolveFrontLayerOpacity,
} from './canvasLayerManager';

export interface BrandedExportOptions {
  artboardWidth: number;
  artboardHeight: number;
  format?: 'png' | 'jpg';
  scaleMultiplier?: number;
  publicUrl?: string;
}

const FOOTER_HEIGHT_1X = 88;
const WATERMARK_TEXT = 'Bloomcraft AI';
const FOOTER_TITLE = 'Dibuat dari Bloomcraft AI';

function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Gagal merender snapshot rangkaian kanvas.'));
    img.src = dataUrl;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawTiledDiagonalWatermark(
  ctx: CanvasRenderingContext2D,
  artWidth: number,
  artHeight: number
): void {
  const stepX = 210;
  const stepY = 120;
  const angleRad = (-24 * Math.PI) / 180;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, artWidth, artHeight);
  ctx.clip();

  ctx.font = '500 18px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(54, 28, 61, 0.06)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let rowIndex = 0;
  for (let y = -stepY; y <= artHeight + stepY; y += stepY) {
    const xOffset = (rowIndex % 2) * (stepX / 2);
    for (let x = -stepX; x <= artWidth + stepX; x += stepX) {
      ctx.save();
      ctx.translate(x + xOffset, y);
      ctx.rotate(angleRad);
      ctx.fillText(WATERMARK_TEXT, 0, 0);
      ctx.restore();
    }
    rowIndex += 1;
  }

  ctx.restore();
}

function captureTransparentBouquetSnapshot(
  fabricCanvas: Canvas,
  artWidth: number,
  artHeight: number,
  scaleMultiplier: number
): string {
  const previousActive = fabricCanvas.getActiveObject();
  const originalVpt = fabricCanvas.viewportTransform
    ? ([...fabricCanvas.viewportTransform] as [
        number,
        number,
        number,
        number,
        number,
        number,
      ])
    : ([1, 0, 0, 1, 0, 0] as [number, number, number, number, number, number]);
  const originalBg = fabricCanvas.backgroundColor;

  const artboardVisibilitySnapshots = fabricCanvas
    .getObjects()
    .filter((obj) => getObjectMeta(obj).isArtboard)
    .map((obj) => ({ obj, visible: obj.visible }));

  try {
    fabricCanvas.discardActiveObject();
    fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    fabricCanvas.backgroundColor = '';
    artboardVisibilitySnapshots.forEach(({ obj }) => {
      obj.set('visible', false);
    });
    enforceLayerStack(fabricCanvas);
    fabricCanvas.getObjects().forEach((obj) => {
      const meta = getObjectMeta(obj);
      if (meta.wrappingRole === 'wrapping-front') {
        obj.set('opacity', resolveFrontLayerOpacity(meta.frontLayerOpacity));
      } else if (meta.wrappingRole === 'wrapping-back') {
        obj.set('opacity', 1);
      }
    });
    fabricCanvas.renderAll();

    return fabricCanvas.toDataURL({
      format: 'png',
      multiplier: scaleMultiplier,
      left: 0,
      top: 0,
      width: artWidth,
      height: artHeight,
    });
  } finally {
    artboardVisibilitySnapshots.forEach(({ obj, visible }) => {
      obj.set('visible', visible);
    });
    fabricCanvas.backgroundColor = originalBg;
    fabricCanvas.setViewportTransform(originalVpt);
    if (previousActive) {
      fabricCanvas.setActiveObject(previousActive);
    }
    fabricCanvas.requestRenderAll();
  }
}

function triggerCanvasDownload(
  canvasEl: HTMLCanvasElement,
  format: 'png' | 'jpg'
): Promise<void> {
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.92 : 1;
  const filename = `bloomcraft-ai-buket-${Date.now()}.${format}`;

  return new Promise((resolve) => {
    canvasEl.toBlob(
      (blob) => {
        if (blob) {
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = filename;
          link.click();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
          resolve();
          return;
        }

        const fallbackUrl = canvasEl.toDataURL(mimeType, quality);
        const link = document.createElement('a');
        link.href = fallbackUrl;
        link.download = filename;
        link.click();
        resolve();
      },
      mimeType,
      quality
    );
  });
}

/**
 * Branded Canvas Export Engine:
 * 1. Latar putih bersih + pola watermark diagonal transparan berulang "Bloomcraft AI" di belakang objek buket
 * 2. Snapshot transparan rangkaian bunga & wrapping di atas watermark
 * 3. Footer strip bawah bertuliskan "Dibuat dari Bloomcraft AI", domain bersih, & QR Code menuju VITE_APP_PUBLIC_URL
 */
export async function exportBrandedBouquetImage(
  fabricCanvas: Canvas,
  options: BrandedExportOptions
): Promise<void> {
  const artWidth = options.artboardWidth;
  const artHeight = options.artboardHeight;
  const scale = options.scaleMultiplier ?? 2;
  const format = options.format ?? 'png';
  const targetPublicUrl = (options.publicUrl || env.appPublicUrl).replace(
    /\/+$/,
    ''
  );
  const displayDomain = targetPublicUrl.replace(/^https?:\/\//, '');

  const totalWidth = artWidth;
  const totalHeight = artHeight + FOOTER_HEIGHT_1X;

  const offscreen = document.createElement('canvas');
  offscreen.width = Math.round(totalWidth * scale);
  offscreen.height = Math.round(totalHeight * scale);

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung 2D canvas untuk ekspor gambar.');
  }

  ctx.scale(scale, scale);

  // Lapisan 1: Latar putih bersih & pola watermark diagonal transparan berulang di belakang buket
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, artWidth, artHeight);
  drawTiledDiagonalWatermark(ctx, artWidth, artHeight);

  // Lapisan 2: Snapshot transparan rangkaian bunga & wrapping dari Fabric.js
  const snapshotDataUrl = captureTransparentBouquetSnapshot(
    fabricCanvas,
    artWidth,
    artHeight,
    scale
  );
  const snapshotImg = await loadImageFromDataUrl(snapshotDataUrl);
  ctx.drawImage(snapshotImg, 0, 0, artWidth, artHeight);

  // Lapisan 3: Footer Strip Bawah ("Dibuat dari Bloomcraft AI" + Barcode/QR Link dari env.appPublicUrl)
  ctx.fillStyle = '#faf8fc';
  ctx.fillRect(0, artHeight, totalWidth, FOOTER_HEIGHT_1X);

  ctx.strokeStyle = '#e5e0eb';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, artHeight + 0.5);
  ctx.lineTo(totalWidth, artHeight + 0.5);
  ctx.stroke();

  // Sisi Kiri Footer
  const textLeftX = 24;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '600 15px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#361c3d';
  ctx.fillText(FOOTER_TITLE, textLeftX, artHeight + 39);

  ctx.font = '400 12px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#6b5e7a';
  ctx.fillText(displayDomain, textLeftX, artHeight + 59);

  // Sisi Kanan Footer: QR Code 60x60 (dirender 120x120 untuk ketajaman Retina)
  const qrBoxSize = 60;
  const qrX = totalWidth - 24 - qrBoxSize;
  const qrY = artHeight + Math.round((FOOTER_HEIGHT_1X - qrBoxSize) / 2);

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetPublicUrl, {
    width: qrBoxSize * 2,
    margin: 1,
    color: {
      dark: '#361c3d',
      light: '#ffffff',
    },
  });

  ctx.save();
  drawRoundedRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  ctx.drawImage(qrCanvas, qrX, qrY, qrBoxSize, qrBoxSize);
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, qrX + 0.5, qrY + 0.5, qrBoxSize - 1, qrBoxSize - 1, 4);
  ctx.strokeStyle = '#e5e0eb';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  await triggerCanvasDownload(offscreen, format);
}
