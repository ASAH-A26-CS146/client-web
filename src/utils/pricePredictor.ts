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
import {
  getObjectMeta,
  isFillerObject,
  isOtherObject,
  isWrappingObject,
} from './canvasLayerManager';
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
      fillers: [],
      totalFillers: 0,
      fillersSubtotal: 0,
      wrapping: null,
      wrappingSubtotal: 0,
      others: [],
      totalOthers: 0,
      othersSubtotal: 0,
      arrangementFee: 0,
      complexityLabel: 'Simple',
      totalEstimatedPrice: 0,
      minPriceRange: 0,
      maxPriceRange: 0,
    };
  }

  const rules = pricingRules ?? DEFAULT_PRICING_RULES;
  const objects = canvas
    .getObjects()
    .filter((obj) => !getObjectMeta(obj).isArtboard && obj.visible !== false);

  // 1. Aggregate Flower, Filler, and Other items by assetId/name
  const flowerMap = new Map<
    string,
    { assetId: string; name: string; quantity: number; unitPrice: number }
  >();
  const fillerMap = new Map<
    string,
    { assetId: string; name: string; quantity: number; unitPrice: number }
  >();
  const otherMap = new Map<
    string,
    { assetId: string; name: string; quantity: number; unitPrice: number }
  >();

  const aggregateLineItem = (
    targetMap: Map<
      string,
      { assetId: string; name: string; quantity: number; unitPrice: number }
    >,
    meta: ReturnType<typeof getObjectMeta>,
    fallbackName: string
  ) => {
    const itemName = meta.assetName || meta.name || fallbackName;
    const key = (meta.assetId || itemName).toLowerCase();
    const itemUnitPrice =
      typeof meta.unitPrice === 'number' && meta.unitPrice > 0
        ? meta.unitPrice
        : 0;
    const existing = targetMap.get(key);
    if (existing) {
      existing.quantity += 1;
      if (itemUnitPrice > 0 && existing.unitPrice === 0) {
        existing.unitPrice = itemUnitPrice;
      }
    } else {
      targetMap.set(key, {
        assetId: meta.assetId || key,
        name: itemName,
        quantity: 1,
        unitPrice: itemUnitPrice,
      });
    }
  };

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

    if (isOtherObject(obj)) {
      aggregateLineItem(otherMap, meta, 'Aksesoris');
      continue;
    }

    if (isFillerObject(obj)) {
      aggregateLineItem(fillerMap, meta, 'Filler');
      continue;
    }

    // Flower item
    aggregateLineItem(flowerMap, meta, 'Bunga');
  }

  const toLineItems = (
    sourceMap: Map<
      string,
      { assetId: string; name: string; quantity: number; unitPrice: number }
    >
  ): FlowerLineItem[] =>
    Array.from(sourceMap.values()).map((item) => ({
      assetId: item.assetId,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.unitPrice * item.quantity,
    }));

  const flowers = toLineItems(flowerMap);
  const fillers = toLineItems(fillerMap);
  const others = toLineItems(otherMap);

  const totalStems = flowers.reduce((sum, f) => sum + f.quantity, 0);
  const flowersSubtotal = flowers.reduce((sum, f) => sum + f.subtotal, 0);
  const totalFillers = fillers.reduce((sum, f) => sum + f.quantity, 0);
  const fillersSubtotal = fillers.reduce((sum, f) => sum + f.subtotal, 0);
  const totalOthers = others.reduce((sum, f) => sum + f.quantity, 0);
  const othersSubtotal = others.reduce((sum, f) => sum + f.subtotal, 0);
  const wrappingSubtotal = detectedWrapping ? detectedWrapping.price : 0;

  const hasAnyItem =
    totalStems > 0 ||
    totalFillers > 0 ||
    totalOthers > 0 ||
    Boolean(detectedWrapping);
  const arrangementFee = hasAnyItem ? rules.baseArrangementFee : 0;

  const totalDecorCount = totalStems + totalFillers;
  const complexityLabel: PriceEstimateResult['complexityLabel'] =
    totalDecorCount >= 8 ? 'Grand Bouquet' : totalDecorCount >= 4 ? 'Balanced' : 'Simple';

  const totalEstimatedPrice =
    flowersSubtotal +
    fillersSubtotal +
    wrappingSubtotal +
    othersSubtotal +
    arrangementFee;
  const variance = hasAnyItem
    ? Math.round((totalEstimatedPrice * rules.priceRangeTolerancePercent) / 100)
    : 0;
  const minPriceRange = Math.max(0, totalEstimatedPrice - variance);
  const maxPriceRange = totalEstimatedPrice + variance;

  return {
    flowers,
    totalStems,
    flowersSubtotal,
    fillers,
    totalFillers,
    fillersSubtotal,
    wrapping: detectedWrapping,
    wrappingSubtotal,
    others,
    totalOthers,
    othersSubtotal,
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

  const fillerSection =
    estimate.fillers.length > 0
      ? [
          '',
          '*Fillers:*',
          estimate.fillers
            .map((f) => `- ${f.name} (${f.quantity} pcs)`)
            .join('\n'),
        ]
      : [];

  const wrappingLine = estimate.wrapping
    ? `- Varian: ${estimate.wrapping.variantName} (Ukuran: ${estimate.wrapping.sizeTier})`
    : '- Tanpa Wrapping';

  const otherSection =
    estimate.others.length > 0
      ? [
          '',
          '*Aksesoris (Others):*',
          estimate.others
            .map((o) => `- ${o.name} (${o.quantity} pcs)`)
            .join('\n'),
        ]
      : [];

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
    ...fillerSection,
    '',
    '*Wrapping:*',
    wrappingLine,
    ...otherSection,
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
