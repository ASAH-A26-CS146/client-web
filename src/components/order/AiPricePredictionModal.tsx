import React, { useEffect, useState } from 'react';
import { Download, Loader2, MessageCircle, Send } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { PriceEstimateResult } from '../../types/canvas.types';
import {
  buildWhatsAppOrderUrl,
  formatRupiah,
  predictBouquetPrice,
} from '../../utils/pricePredictor';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';

export const AiPricePredictionModal: React.FC = () => {
  const {
    canvas,
    isPriceModalOpen,
    setIsPriceModalOpen,
    exportCanvas,
    storeSettings,
  } = useCanvasContext();

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [estimate, setEstimate] = useState<PriceEstimateResult | null>(null);
  const [customerName, setCustomerName] = useState<string>('');
  const [greetingNote, setGreetingNote] = useState<string>('');

  useEffect(() => {
    if (!isPriceModalOpen) return;

    setIsAnalyzing(true);
    const result = predictBouquetPrice(canvas, storeSettings?.pricingRules);
    setEstimate(result);

    const timer = setTimeout(() => {
      setIsAnalyzing(false);
    }, 600);

    return () => clearTimeout(timer);
  }, [isPriceModalOpen, canvas, storeSettings]);

  if (!isPriceModalOpen || !estimate) return null;

  const handleOrderViaWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const waUrl = buildWhatsAppOrderUrl({
      estimate,
      customerName,
      greetingNote,
      whatsappNumber: storeSettings?.storeProfile.whatsappNumber,
    });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadCanvas = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportCanvas('png');
    } finally {
      setIsExporting(false);
    }
  };

  const hasAnyItem =
    estimate.totalStems > 0 ||
    estimate.totalFillers > 0 ||
    estimate.totalOthers > 0 ||
    Boolean(estimate.wrapping);

  return (
    <Dialog open={isPriceModalOpen} onOpenChange={setIsPriceModalOpen}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-lg p-0 rounded-[18px] border border-[#cbbba7] bg-[#f7f1e7] text-[#26221e] shadow-[0_12px_30px_rgba(94,115,92,0.16),4px_5px_0px_#dfd4c3]"
      >
        <DialogHeader className="border-b border-dashed border-[#cbbba7] bg-[#fcf9f4] px-5 py-4 rounded-t-[18px]">
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="font-display text-lg font-semibold text-[#26221e]">
              Estimasi harga buket
            </DialogTitle>
            <span className="font-hand text-lg text-[#5e735c]">
              ~ siap pesan ke WA
            </span>
          </div>
          <DialogDescription className="text-xs text-[#5c5349]">
            Rincian berdasarkan susunan bunga dan ukuran wrapping di kanvas
          </DialogDescription>
        </DialogHeader>

        {isAnalyzing ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[260px]">
            <Loader2 className="w-6 h-6 animate-spin text-[#5e735c]" />
            <p className="font-hand text-xl text-[#26221e]">
              Menghitung estimasi harga...
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleOrderViaWhatsApp}
            className="flex flex-1 min-h-0 flex-col"
          >
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
              {/* Main Price Summary Card */}
              <div className="p-4 rounded-[14px] bg-[#fcf9f4] border border-dashed border-[#c98b93] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#6e3f46]">
                    Total estimasi harga
                  </div>
                  <div className="font-display text-2xl font-semibold text-[#3f523e] mt-0.5 tabular-nums">
                    {formatRupiah(estimate.totalEstimatedPrice)}
                  </div>
                  {hasAnyItem && (
                    <p className="text-xs text-[#5c5349] mt-0.5 tabular-nums">
                      Kisaran harga:{' '}
                      <span className="font-medium text-[#26221e]">
                        {formatRupiah(estimate.minPriceRange)} -{' '}
                        {formatRupiah(estimate.maxPriceRange)}
                      </span>
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isExporting}
                  onClick={() => void handleDownloadCanvas()}
                  className="h-9 px-3 rounded-full border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] text-xs shrink-0 cursor-pointer"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5e735c]" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#5e735c]" />
                  )}
                  <span>
                    {isExporting ? 'Menyiapkan gambar...' : 'Unduh desain kanvas'}
                  </span>
                </Button>
              </div>

              {/* Item Breakdown Rows */}
              <div className="rounded-[14px] border border-[#dfd5c7] bg-[#fcf9f4] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#5c5349]">
                  <span>Rincian komposisi</span>
                  <span className="rounded-full border border-dashed border-[#c98b93] bg-[#dfb3b8]/25 px-2.5 py-0.5 text-[#6e3f46] tabular-nums">
                    {estimate.totalStems + estimate.totalFillers + estimate.totalOthers}{' '}
                    elemen
                  </span>
                </div>

                <div className="divide-y divide-dashed divide-[#e5dccf] text-xs">
                  {estimate.flowers.length === 0 ? (
                    <div className="py-2 font-hand text-lg text-[#786c60]">
                      Belum ada bunga yang ditambahkan ke kanvas
                    </div>
                  ) : (
                    estimate.flowers.map((flower) => (
                      <div
                        key={`flower-${flower.assetId}`}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-[#26221e]">
                          {flower.name} ({flower.quantity} tangkai)
                        </span>
                        <span className="font-medium text-[#3f523e] shrink-0 tabular-nums">
                          {formatRupiah(flower.subtotal)}
                        </span>
                      </div>
                    ))
                  )}

                  {estimate.fillers.map((filler) => (
                    <div
                      key={`filler-${filler.assetId}`}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-[#26221e]">
                        Filler: {filler.name} ({filler.quantity} pcs)
                      </span>
                      <span className="font-medium text-[#3f523e] shrink-0 tabular-nums">
                        {formatRupiah(filler.subtotal)}
                      </span>
                    </div>
                  ))}

                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#26221e]">
                      {estimate.wrapping
                        ? `Wrapping ${estimate.wrapping.variantName} (${estimate.wrapping.sizeTier})`
                        : 'Tanpa wrapping'}
                    </span>
                    <span className="font-medium text-[#3f523e] shrink-0 tabular-nums">
                      {formatRupiah(estimate.wrappingSubtotal)}
                    </span>
                  </div>

                  {estimate.others.map((other) => (
                    <div
                      key={`other-${other.assetId}`}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-[#26221e]">
                        Aksesoris: {other.name} ({other.quantity} pcs)
                      </span>
                      <span className="font-medium text-[#3f523e] shrink-0 tabular-nums">
                        {formatRupiah(other.subtotal)}
                      </span>
                    </div>
                  ))}

                  <div className="py-2 flex items-center justify-between gap-2 text-[#5c5349]">
                    <span>Jasa merangkai buket</span>
                    <span className="font-medium text-[#26221e] tabular-nums">
                      {formatRupiah(estimate.arrangementFee)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Customer Inputs */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="order-customer-name"
                    className="block text-xs font-medium text-[#26221e] mb-1"
                  >
                    Nama pemesan{' '}
                    <span className="font-hand text-base text-[#5e735c]">
                      (opsional)
                    </span>
                  </label>
                  <Input
                    id="order-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Contoh: Nadia Putri"
                    className="rounded-[10px] border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] text-[14px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-greeting-note"
                    className="block text-xs font-medium text-[#26221e] mb-1"
                  >
                    Catatan kartu ucapan{' '}
                    <span className="font-hand text-base text-[#5e735c]">
                      (opsional, bisa beberapa baris)
                    </span>
                  </label>
                  <Textarea
                    id="order-greeting-note"
                    rows={3}
                    value={greetingNote}
                    onChange={(e) => setGreetingNote(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder={
                      'Contoh:\nSelamat wisuda!\nSemoga ilmu yang didapat bermanfaat dan sukses selalu.'
                    }
                    className="rounded-[10px] border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] text-[14px]"
                  />
                </div>
              </div>
            </div>

            {/* Pinned Footer Primary CTA Button */}
            <DialogFooter className="border-t border-dashed border-[#cbbba7] bg-[#fcf9f4] px-5 py-4 rounded-b-[18px]">
              <Button
                type="submit"
                disabled={!hasAnyItem}
                className="w-full h-11 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] shadow-[0_3px_0px_#c98b93] font-semibold text-sm cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp</span>
                <Send className="w-3.5 h-3.5 ml-0.5" />
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};