import type { Canvas } from 'fabric';
import type {
  FlowerLineItem,
  KatalogProduct,
  PriceEstimateResult,
  StorePricingRules,
  WorkshopSession,
  WrappingEstimateItem,
  WrappingSizeTier,
} from '../types/canvas.types';
import { getObjectMeta, isWrappingObject } from './canvasLayerManager';
import { formatRupiah } from './formatters';

export { formatRupiah };

// Fallback darurat yang aman hanya dipakai jika GET /settings belum selesai dimuat atau sedang gangguan
const EMERGENCY_WHATSAPP_FALLBACK = '6281234567890';
const DEFAULT_PRICING_RULES: StorePricingRules = {
  baseArrangementFee: 25000,
  smallScaleMax: 0.9,
  mediumScaleMax: 1.18,
  smallWrappingMultiplier: 0.75,
  mediumWrappingMultiplier: 1.0,
  largeWrappingMultiplier: 1.35,
  priceRangeTolerancePercent: 5,
};

function classifyWrappingSize(
  scaleRatio: number,
  smallScaleMax: number,
  mediumScaleMax: number
): WrappingSizeTier {
  if (scaleRatio < smallScaleMax) return 'Small';
  if (scaleRatio > mediumScaleMax) return 'Large';
  return 'Medium';
}

function resolveWhatsAppNumber(whatsappNumber?: string): string {
  const cleaned = whatsappNumber?.trim();
  if (cleaned && /^\d{8,15}$/.test(cleaned)) {
    return cleaned;
  }
  return EMERGENCY_WHATSAPP_FALLBACK;
}

/**
 * Memindai seluruh objek aktif pada Fabric.js canvas untuk menghitung AI Price Prediction
 * menggunakan `unitPrice` (GET /assets/flowers), `basePrice` (GET /assets/wrappings),
 * dan `pricingRules` (GET /settings).
 */
export function predictBouquetPrice(
  canvas: Canvas | null,
  pricingRules?: StorePricingRules | null
): PriceEstimateResult {
  if (!canvas) {
    return {
      flowers: [],
      totalStems: 0,
      flowersSubtotal: 0,
      wrapping: null,
      wrappingSubtotal: 0,
      arrangementFee: 0,
      complexityLabel: 'Simple',
      totalEstimatedPrice: 0,
      minPriceRange: 0,
      maxPriceRange: 0,
    };
  }

  const rules = pricingRules ?? DEFAULT_PRICING_RULES;
  const objects = canvas.getObjects().filter((obj) => !getObjectMeta(obj).isArtboard);

  // 1. Aggregate Flower Stems by Name
  const flowerMap = new Map<
    string,
    { assetId: string; name: string; quantity: number; unitPrice: number }
  >();

  let detectedWrapping: WrappingEstimateItem | null = null;

  for (const obj of objects) {
    const meta = getObjectMeta(obj);

    if (isWrappingObject(obj)) {
      // Only inspect wrapping-front (or first wrapping object) so the linked pair is counted once
      if (meta.wrappingRole === 'wrapping-back' && detectedWrapping) continue;

      const rawName = (
        meta.wrappingName ||
        meta.assetName ||
        meta.name ||
        'Wrapping'
      ).replace(/^Wrapping\s+/i, '');
      const renderedMax = Math.max(obj.getScaledWidth(), obj.getScaledHeight());
      const baseMax = meta.targetMaxDimension || 360;
      const scaleRatio = Number((renderedMax / baseMax).toFixed(2));
      const sizeTier = classifyWrappingSize(
        scaleRatio,
        rules.smallScaleMax,
        rules.mediumScaleMax
      );

      const basePrice =
        typeof meta.basePrice === 'number' && meta.basePrice > 0
          ? meta.basePrice
          : 0;

      const multiplier =
        sizeTier === 'Small'
          ? rules.smallWrappingMultiplier
          : sizeTier === 'Large'
            ? rules.largeWrappingMultiplier
            : rules.mediumWrappingMultiplier;

      const wrappingPrice = Math.round(basePrice * multiplier);

      detectedWrapping = {
        variantName: rawName,
        sizeTier,
        scaleRatio,
        price: wrappingPrice,
      };
      continue;
    }

    // Flower item
    const flowerName = meta.assetName || meta.name || 'Bunga';
    const key = (meta.assetId || flowerName).toLowerCase();
    const itemUnitPrice =
      typeof meta.unitPrice === 'number' && meta.unitPrice > 0
        ? meta.unitPrice
        : 0;
    const existing = flowerMap.get(key);
    if (existing) {
      existing.quantity += 1;
      if (itemUnitPrice > 0 && existing.unitPrice === 0) {
        existing.unitPrice = itemUnitPrice;
      }
    } else {
      flowerMap.set(key, {
        assetId: meta.assetId || key,
        name: flowerName,
        quantity: 1,
        unitPrice: itemUnitPrice,
      });
    }
  }

  const flowers: FlowerLineItem[] = Array.from(flowerMap.values()).map((item) => ({
    assetId: item.assetId,
    name: item.name,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: item.unitPrice * item.quantity,
  }));

  const totalStems = flowers.reduce((sum, f) => sum + f.quantity, 0);
  const flowersSubtotal = flowers.reduce((sum, f) => sum + f.subtotal, 0);
  const wrappingSubtotal = detectedWrapping ? detectedWrapping.price : 0;

  const hasAnyItem = totalStems > 0 || Boolean(detectedWrapping);
  const arrangementFee = hasAnyItem ? rules.baseArrangementFee : 0;

  const complexityLabel: PriceEstimateResult['complexityLabel'] =
    totalStems >= 8 ? 'Grand Bouquet' : totalStems >= 4 ? 'Balanced' : 'Simple';

  const totalEstimatedPrice = flowersSubtotal + wrappingSubtotal + arrangementFee;
  const variance = hasAnyItem
    ? Math.round((totalEstimatedPrice * rules.priceRangeTolerancePercent) / 100)
    : 0;
  const minPriceRange = Math.max(0, totalEstimatedPrice - variance);
  const maxPriceRange = totalEstimatedPrice + variance;

  return {
    flowers,
    totalStems,
    flowersSubtotal,
    wrapping: detectedWrapping,
    wrappingSubtotal,
    arrangementFee,
    complexityLabel,
    totalEstimatedPrice,
    minPriceRange,
    maxPriceRange,
  };
}

/**
 * Generates a pre-formatted WhatsApp order URL (`https://wa.me/...`) with the bouquet breakdown.
 */
export function buildWhatsAppOrderUrl(params: {
  estimate: PriceEstimateResult;
  customerName: string;
  greetingNote: string;
  whatsappNumber?: string;
}): string {
  const { estimate, customerName, greetingNote, whatsappNumber } = params;
  const targetWa = resolveWhatsAppNumber(whatsappNumber);

  const flowerLines =
    estimate.flowers.length > 0
      ? estimate.flowers
          .map((f) => `- ${f.name} (${f.quantity} tangkai)`)
          .join('\n')
      : '- (Belum ada bunga dipilih)';

  const wrappingLine = estimate.wrapping
    ? `- Varian: ${estimate.wrapping.variantName} (Ukuran: ${estimate.wrapping.sizeTier})`
    : '- Tanpa Wrapping';

  const cleanName = customerName.trim() || '-';
  const cleanNote = greetingNote.replace(/\r\n/g, '\n').trim() || '-';
  const formattedNoteLine = cleanNote.includes('\n')
    ? `*Catatan Kartu Ucapan:*\n${cleanNote}`
    : `*Catatan Kartu Ucapan:* ${cleanNote}`;

  const message = [
    'Halo Bloomcraft! Saya ingin memesan custom buket bunga dengan rincian berikut:',
    '',
    '*Komposisi Bunga:*',
    flowerLines,
    '',
    '*Wrapping:*',
    wrappingLine,
    '',
    `*Estimasi Harga AI:* ${formatRupiah(estimate.totalEstimatedPrice)}`,
    `*Nama Pemesan:* ${cleanName}`,
    formattedNoteLine,
    '',
    'Mohon info ketersediaan dan langkah pembayarannya ya. Terima kasih!',
  ].join('\n');

  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${targetWa}?text=${encodedMessage}`;
}

/**
 * Generates a pre-formatted WhatsApp order URL for a ready-made Katalog product.
 */
export function buildKatalogWhatsAppOrderUrl(params: {
  product: KatalogProduct;
  customerName: string;
  greetingNote: string;
  whatsappNumber?: string;
}): string {
  const { product, customerName, greetingNote, whatsappNumber } = params;
  const targetWa = resolveWhatsAppNumber(whatsappNumber);
  const finalPrice = product.discountPrice ?? product.price;
  const flowersList = product.flowersIncluded
    .map((f) => `- ${f.name} (${f.quantity} tangkai)`)
    .join('\n');

  const cleanName = customerName.trim() || '-';
  const cleanNote = greetingNote.replace(/\r\n/g, '\n').trim() || '-';
  const formattedNoteLine = cleanNote.includes('\n')
    ? `*Catatan kartu ucapan:*\n${cleanNote}`
    : `*Catatan kartu ucapan:* ${cleanNote}`;

  const message = [
    'Halo Bloomcraft! Saya ingin memesan produk dari Katalog dengan rincian berikut:',
    '',
    `*Nama produk:* ${product.name}`,
    `*Ukuran:* ${product.size}`,
    `*Warna wrapping:* ${product.wrappingColor}`,
    '',
    '*Komposisi bunga:*',
    flowersList,
    '',
    `*Harga katalog:* ${formatRupiah(finalPrice)}`,
    `*Nama pemesan:* ${cleanName}`,
    formattedNoteLine,
    '',
    'Mohon info ketersediaan dan langkah pembayarannya ya. Terima kasih!',
  ].join('\n');

  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${targetWa}?text=${encodedMessage}`;
}

/**
 * Generates a pre-formatted WhatsApp registration URL for a Workshop session.
 */
export function buildWorkshopWhatsAppUrl(params: {
  session: WorkshopSession;
  participantName: string;
  participantCount: number;
  notes: string;
  whatsappNumber?: string;
}): string {
  const { session, participantName, participantCount, notes, whatsappNumber } =
    params;
  const targetWa = resolveWhatsAppNumber(whatsappNumber);
  const totalFee = session.price * participantCount;
  const cleanName = participantName.trim() || '-';
  const cleanNotes = notes.replace(/\r\n/g, '\n').trim() || '-';
  const formattedNotesLine = cleanNotes.includes('\n')
    ? `Catatan:\n${cleanNotes}`
    : `Catatan: ${cleanNotes}`;

  const message = [
    'Halo Bloomcraft, saya ingin mendaftar workshop merangkai bunga:',
    '',
    `Kelas: ${session.title}`,
    `Jadwal: ${session.dateLabel} (${session.timeLabel})`,
    `Nama Peserta: ${cleanName}`,
    `Jumlah Peserta: ${participantCount} orang`,
    `Total Biaya: ${formatRupiah(totalFee)}`,
    formattedNotesLine,
    '',
    'Mohon info ketersediaan slot dan pembayaran. Terima kasih!',
  ].join('\n');

  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${targetWa}?text=${encodedMessage}`;
}
