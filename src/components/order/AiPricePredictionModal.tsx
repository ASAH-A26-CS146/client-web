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
        className="sm:max-w-lg p-0"
      >
        <DialogHeader>
          <DialogTitle>Estimasi harga buket</DialogTitle>
          <DialogDescription>
            Rincian berdasarkan susunan bunga dan ukuran wrapping di kanvas
          </DialogDescription>
        </DialogHeader>

        {isAnalyzing ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[260px]">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-sm font-medium text-foreground">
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
              <div className="p-4 rounded-lg bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Total estimasi harga
                  </div>
                  <div className="text-2xl font-semibold text-foreground mt-0.5 tabular-nums">
                    {formatRupiah(estimate.totalEstimatedPrice)}
                  </div>
                  {hasAnyItem && (
                    <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                      Kisaran harga:{' '}
                      <span className="font-medium text-foreground">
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
                  className="h-9 px-3 rounded-md text-xs shrink-0"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isExporting ? 'Menyiapkan gambar...' : 'Unduh desain kanvas'}
                  </span>
                </Button>
              </div>

              {/* Item Breakdown Rows */}
              <div className="rounded-lg border border-border bg-card p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>Rincian komposisi</span>
                  <span className="tabular-nums">
                    {estimate.totalStems + estimate.totalFillers + estimate.totalOthers}{' '}
                    elemen
                  </span>
                </div>

                <div className="divide-y divide-border text-xs">
                  {estimate.flowers.length === 0 ? (
                    <div className="py-2 text-muted-foreground">
                      Belum ada bunga yang ditambahkan ke kanvas
                    </div>
                  ) : (
                    estimate.flowers.map((flower) => (
                      <div
                        key={`flower-${flower.assetId}`}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-foreground">
                          {flower.name} ({flower.quantity} tangkai)
                        </span>
                        <span className="font-medium text-foreground shrink-0 tabular-nums">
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
                      <span className="text-foreground">
                        Filler: {filler.name} ({filler.quantity} pcs)
                      </span>
                      <span className="font-medium text-foreground shrink-0 tabular-nums">
                        {formatRupiah(filler.subtotal)}
                      </span>
                    </div>
                  ))}

                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-foreground">
                      {estimate.wrapping
                        ? `Wrapping ${estimate.wrapping.variantName} (${estimate.wrapping.sizeTier})`
                        : 'Tanpa wrapping'}
                    </span>
                    <span className="font-medium text-foreground shrink-0 tabular-nums">
                      {formatRupiah(estimate.wrappingSubtotal)}
                    </span>
                  </div>

                  {estimate.others.map((other) => (
                    <div
                      key={`other-${other.assetId}`}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-foreground">
                        Aksesoris: {other.name} ({other.quantity} pcs)
                      </span>
                      <span className="font-medium text-foreground shrink-0 tabular-nums">
                        {formatRupiah(other.subtotal)}
                      </span>
                    </div>
                  ))}

                  <div className="py-2 flex items-center justify-between gap-2 text-muted-foreground">
                    <span>Jasa merangkai buket</span>
                    <span className="font-medium text-foreground tabular-nums">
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
                    className="block text-xs font-medium text-foreground mb-1"
                  >
                    Nama pemesan{' '}
                    <span className="text-muted-foreground">(opsional)</span>
                  </label>
                  <Input
                    id="order-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Contoh: Nadia Putri"
                    className="rounded-md text-[14px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-greeting-note"
                    className="block text-xs font-medium text-foreground mb-1"
                  >
                    Catatan kartu ucapan{' '}
                    <span className="text-muted-foreground">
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
                    className="rounded-md text-[14px]"
                  />
                </div>
              </div>
            </div>

            {/* Pinned Footer Primary CTA Button */}
            <DialogFooter>
              <Button
                type="submit"
                disabled={!hasAnyItem}
                className="w-full h-11 rounded-md font-semibold text-sm"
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
