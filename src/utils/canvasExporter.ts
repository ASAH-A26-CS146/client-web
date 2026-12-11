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
  outputSize?: number;
  scaleMultiplier?: number;
  publicUrl?: string;
}

const DEFAULT_EXPORT_SIZE = 2048;
const FOOTER_HEIGHT_1X = 96;
const WATERMARK_TEXT = 'Bloomcraft AI';
const FOOTER_EYEBROW = 'dirangkai khusus melalui';
const FOOTER_TITLE = 'Dibuat dari Bloomcraft AI';
const FOOTER_QR_CAPTION = 'Scan untuk coba';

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
  const stepX = 250;
  const stepY = 148;
  const angleRad = (-20 * Math.PI) / 180;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, artWidth, artHeight);
  ctx.clip();

  ctx.font = 'italic 400 17px "Fraunces", Georgia, serif';
  ctx.fillStyle = 'rgba(94, 115, 92, 0.028)';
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
  const outputSize = options.outputSize ?? DEFAULT_EXPORT_SIZE;
  const format = options.format ?? 'png';
  const targetPublicUrl = (options.publicUrl || env.appPublicUrl).replace(
    /\/+$/,
    ''
  );
  const displayDomain = targetPublicUrl.replace(/^https?:\/\//, '');

  // Pastikan web fonts (Fraunces, Caveat, Plus Jakarta Sans) sudah termuat sebelum menggambar teks
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // lanjutkan dengan fallback font jika browser gagal memuat font
    }
  }

  // Komposisi akhir tepat 2048 × 2048 px (1:1) agar tajam di berbagai platform
  const offscreen = document.createElement('canvas');
  offscreen.width = outputSize;
  offscreen.height = outputSize;

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung 2D canvas untuk ekspor gambar.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const logicalTotalHeight = artHeight + FOOTER_HEIGHT_1X;
  const uiScale = outputSize / logicalTotalHeight;
  const footerHeightPx = Math.round(FOOTER_HEIGHT_1X * uiScale);
  const artAreaHeightPx = outputSize - footerHeightPx;

  // Lapisan 1: Kertas studio hangat lembut (radial vignette halus) + bingkai hairline editorial + watermark ultra-halus
  ctx.save();
  ctx.scale(uiScale, uiScale);
  const logicalCanvasWidth = outputSize / uiScale;
  const logicalArtAreaHeight = artAreaHeightPx / uiScale;

  const bgGradient = ctx.createRadialGradient(
    logicalCanvasWidth / 2,
    logicalArtAreaHeight * 0.46,
    logicalCanvasWidth * 0.08,
    logicalCanvasWidth / 2,
    logicalArtAreaHeight / 2,
    logicalCanvasWidth * 0.78
  );
  bgGradient.addColorStop(0, '#FFFDF9');
  bgGradient.addColorStop(0.68, '#FBF7F0');
  bgGradient.addColorStop(1, '#F5EEE2');
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, logicalCanvasWidth, logicalArtAreaHeight);

  // Pola watermark diagonal ultra-halus (opacity sangat rendah) di belakang rangkaian buket
  drawTiledDiagonalWatermark(ctx, logicalCanvasWidth, logicalArtAreaHeight);

  // Bingkai hairline editorial halus di sekeliling area buket
  const frameInset = 14;
  ctx.save();
  drawRoundedRectPath(
    ctx,
    frameInset,
    frameInset,
    logicalCanvasWidth - frameInset * 2,
    logicalArtAreaHeight - frameInset * 2,
    8
  );
  ctx.strokeStyle = 'rgba(203, 187, 167, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Lapisan 2: Snapshot transparan rangkaian bunga & wrapping resolusi tinggi (proporsional 1:1 di tengah)
  const bouquetPaddingPx = Math.round(18 * uiScale);
  const maxBouquetW = outputSize - bouquetPaddingPx * 2;
  const maxBouquetH = artAreaHeightPx - bouquetPaddingPx * 2;
  const bouquetFitScale = Math.min(
    maxBouquetW / artWidth,
    maxBouquetH / artHeight
  );
  const drawBouquetW = artWidth * bouquetFitScale;
  const drawBouquetH = artHeight * bouquetFitScale;
  const drawBouquetX = (outputSize - drawBouquetW) / 2;
  const drawBouquetY = (artAreaHeightPx - drawBouquetH) / 2;

  const snapshotMultiplier =
    options.scaleMultiplier ??
    Math.max(bouquetFitScale, outputSize / Math.max(artWidth, artHeight));
  const snapshotDataUrl = captureTransparentBouquetSnapshot(
    fabricCanvas,
    artWidth,
    artHeight,
    snapshotMultiplier
  );
  const snapshotImg = await loadImageFromDataUrl(snapshotDataUrl);
  ctx.drawImage(
    snapshotImg,
    drawBouquetX,
    drawBouquetY,
    drawBouquetW,
    drawBouquetH
  );

  // Lapisan 3: Footer Editorial Strip Bawah (Tipografi Fraunces + Caveat + Plus Jakarta Sans + QR Code Tajam)
  ctx.save();
  ctx.scale(uiScale, uiScale);

  const footerTopLogical = logicalArtAreaHeight;
  const footerHeightLogical = footerHeightPx / uiScale;

  ctx.fillStyle = '#FCF9F4';
  ctx.fillRect(0, footerTopLogical, logicalCanvasWidth, footerHeightLogical);

  // Garis pemisah atas halus bergaya editorial
  ctx.strokeStyle = '#DFD5C7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, footerTopLogical + 0.5);
  ctx.lineTo(logicalCanvasWidth, footerTopLogical + 0.5);
  ctx.stroke();

  // Aksen titik botani kecil di sisi kiri footer
  const textLeftX = 28;
  ctx.beginPath();
  ctx.arc(textLeftX + 4, footerTopLogical + 24, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#5E735C';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(textLeftX + 13, footerTopLogical + 24, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#C98B93';
  ctx.fill();

  // Sisi Kiri Footer: Eyebrow handwritten (Caveat), Judul Editorial (Fraunces), & Domain (Plus Jakarta Sans)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '600 14px "Caveat", cursive';
  ctx.fillStyle = '#5E735C';
  ctx.fillText(FOOTER_EYEBROW, textLeftX + 22, footerTopLogical + 28);

  ctx.font = '600 18px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#26221E';
  ctx.fillText(FOOTER_TITLE, textLeftX, footerTopLogical + 53);

  ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#6F655B';
  ctx.fillText(displayDomain, textLeftX, footerTopLogical + 72);

  // Sisi Kanan Footer: Label singkat + Kartu QR Code resolusi tinggi
  const qrBoxSize = 62;
  const qrPad = 4;
  const qrCardSize = qrBoxSize + qrPad * 2;
  const qrCardX = logicalCanvasWidth - 26 - qrCardSize;
  const qrCardY =
    footerTopLogical + Math.round((footerHeightLogical - qrCardSize) / 2);

  ctx.textAlign = 'right';
  ctx.font = '500 10px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#786C60';
  ctx.fillText(
    FOOTER_QR_CAPTION,
    qrCardX - 12,
    footerTopLogical + footerHeightLogical / 2 - 2
  );
  ctx.font = 'italic 400 11px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#5E735C';
  ctx.fillText(
    '2D Bouquet Builder',
    qrCardX - 12,
    footerTopLogical + footerHeightLogical / 2 + 13
  );

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetPublicUrl, {
    width: Math.ceil(qrBoxSize * uiScale),
    margin: 1,
    color: {
      dark: '#26221E',
      light: '#ffffff',
    },
  });

  // Kartu QR Code putih bersih dengan border hangat
  ctx.save();
  drawRoundedRectPath(ctx, qrCardX, qrCardY, qrCardSize, qrCardSize, 7);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD5C7';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(
    ctx,
    qrCardX + qrPad,
    qrCardY + qrPad,
    qrBoxSize,
    qrBoxSize,
    4
  );
  ctx.clip();
  ctx.drawImage(
    qrCanvas,
    qrCardX + qrPad,
    qrCardY + qrPad,
    qrBoxSize,
    qrBoxSize
  );
  ctx.restore();

  ctx.restore();

  await triggerCanvasDownload(offscreen, format);
}
