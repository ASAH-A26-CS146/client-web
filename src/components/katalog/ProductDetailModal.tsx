import React, { useEffect, useMemo, useState } from 'react';
import { Flower2, MessageCircle, MessageSquare, Send } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { KatalogProduct } from '../../types/canvas.types';
import {
  buildKatalogWhatsAppOrderUrl,
  formatRupiah,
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
import { Separator } from '../ui/separator';
import { Textarea } from '../ui/textarea';

interface ProductDetailModalProps {
  product: KatalogProduct | null;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  { name: 'Blush Mawar', hex: '#dfb3b8' },
  { name: 'Hijau Sage', hex: '#778e74' },
  { name: 'Krem Kertas', hex: '#efe3cf' },
  { name: 'Terracotta Hangat', hex: '#c9856b' },
];

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
}) => {
  const {
    storeSettings,
    openCanvasBuilderFromProduct,
    openChatBotFromProduct,
  } = useCanvasContext();
  const [customerName, setCustomerName] = useState<string>('');
  const [greetingNote, setGreetingNote] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [isImageError, setIsImageError] = useState<boolean>(false);

  const colorOptions = useMemo(() => {
    if (!product) return COLOR_SWATCHES;
    const baseColor = product.wrappingColor?.trim();
    if (!baseColor) return COLOR_SWATCHES;
    const exists = COLOR_SWATCHES.some(
      (c) => c.name.toLowerCase() === baseColor.toLowerCase()
    );
    return exists
      ? COLOR_SWATCHES
      : [{ name: baseColor, hex: '#d8b4b8' }, ...COLOR_SWATCHES];
  }, [product]);

  useEffect(() => {
    if (product) {
      setIsImageError(false);
      setSelectedColor(product.wrappingColor?.trim() || COLOR_SWATCHES[0].name);
    }
  }, [product]);

  if (!product) return null;

  const handleOrderProductViaWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const noteWithProductAndColor = [
      `Produk dipilih: ${product.name}`,
      selectedColor ? `Pilihan warna: ${selectedColor}` : '',
      greetingNote.trim() ? `Catatan: ${greetingNote.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const waUrl = buildKatalogWhatsAppOrderUrl({
      product: {
        ...product,
        wrappingColor: selectedColor || product.wrappingColor,
      },
      customerName,
      greetingNote: noteWithProductAndColor,
      whatsappNumber: storeSettings?.storeProfile.whatsappNumber,
    });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const finalPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.price;

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-2xl p-0 bg-[#fcf9f4] border-[#dfd5c7] text-[#26221e]"
      >
        <DialogHeader className="border-b border-[#e8dfd2] bg-[#f7f1e7]">
          <DialogTitle className="font-display text-lg text-[#26221e] truncate">
            {product.name}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Quick view foto buket, pilihan warna, dan pemesanan via WhatsApp
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleOrderProductViaWhatsApp}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              {/* Foto Besar Quick View */}
              <div className="sm:col-span-6 min-w-0">
                <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-[#f2e8da] border border-[#dfd5c7] shadow-[0_6px_16px_-10px_rgba(38,34,30,0.2)]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -rotate-1 h-4 w-14 rounded-[2px] bg-[#f3e5c8]/90 border border-[#e2d2b5] z-10"
                  />
                  {product.imageUrl && !isImageError ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      onError={() => setIsImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#5e735c] gap-1">
                      <Flower2 className="w-9 h-9" />
                      <span className="font-hand text-base text-[#5c5349]">
                        {product.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Detail + Pilihan Warna */}
              <div className="sm:col-span-6 min-w-0 flex flex-col justify-between space-y-4">
                <div className="space-y-3 min-w-0">
                  <div className="flex items-baseline gap-2.5 tabular-nums">
                    <span className="font-display text-xl font-semibold text-[#3f523e]">
                      {formatRupiah(finalPrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm text-[#8a7d70] line-through">
                        {formatRupiah(product.price)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-[#5c5349] leading-relaxed">
                    {product.description}
                  </p>

                  {/* Pilihan Warna */}
                  <div className="p-3 rounded-xl bg-[#f7f1e7] border border-[#dfd5c7] space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#26221e] shrink-0">
                        Pilihan warna
                      </span>
                      <span className="font-hand text-base text-[#5e735c] truncate">
                        {selectedColor}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {colorOptions.map((swatch) => {
                        const active = selectedColor === swatch.name;
                        return (
                          <button
                            key={swatch.name}
                            type="button"
                            onClick={() => setSelectedColor(swatch.name)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs border transition-all cursor-pointer ${
                              active
                                ? 'border-[#3f523e] bg-[#fcf9f4] font-semibold text-[#26221e] ring-1 ring-[#5e735c]'
                                : 'border-[#dfd5c7] bg-[#fcf9f4]/70 text-[#5c5349] hover:border-[#c98b93]'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-[#26221e]/20 shrink-0"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span>{swatch.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#f7f1e7] border border-[#dfd5c7] space-y-1.5">
                    <div className="text-xs font-semibold text-[#26221e]">
                      Komposisi buket
                    </div>
                    <div className="divide-y divide-[#e5dccf] text-xs text-[#5c5349]">
                      {product.flowersIncluded.map((fl) => (
                        <div
                          key={fl.name}
                          className="py-1 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <span>{fl.name}</span>
                          <span className="font-medium text-[#26221e] tabular-nums shrink-0">
                            {fl.quantity} tangkai
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2 Tombol CTA Kontekstual Produk (2D Builder & BloomCraft AI) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openCanvasBuilderFromProduct(product)}
                      className="min-w-0 w-full h-auto min-h-10 py-2 px-3 rounded-xl border-[#3f523e] bg-[#f7f1e7] hover:bg-[#5e735c] text-[#3f523e] hover:text-[#fcf9f4] text-xs font-semibold leading-snug whitespace-normal text-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Flower2 className="w-4 h-4 shrink-0" />
                      <span className="min-w-0">Kustomisasi di 2D Builder</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openChatBotFromProduct(product)}
                      className="min-w-0 w-full h-auto min-h-10 py-2 px-3 rounded-xl border-[#c98b93] bg-[#dfb3b8]/35 hover:bg-[#dfb3b8]/65 text-[#26221e] text-xs font-semibold leading-snug whitespace-normal text-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-[#6e3f46] shrink-0" />
                      <span className="min-w-0">Tanya BloomCraft AI</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <Separator className="bg-[#e5dccf]" />

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="modal-customer-name"
                  className="block text-xs font-medium text-[#26221e] mb-1"
                >
                  Nama pemesan{' '}
                  <span className="text-[#786c60]">(opsional)</span>
                </label>
                <Input
                  id="modal-customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Contoh: Nadia Putri"
                  className="rounded-xl border-[#dfd5c7] bg-[#f7f1e7] text-[#26221e] text-[14px]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-greeting-note"
                  className="block text-xs font-medium text-[#26221e] mb-1"
                >
                  Catatan kartu ucapan{' '}
                  <span className="text-[#786c60]">
                    (opsional, nama produk &amp; warna otomatis disertakan)
                  </span>
                </label>
                <Textarea
                  id="modal-greeting-note"
                  rows={2}
                  value={greetingNote}
                  onChange={(e) => setGreetingNote(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Contoh: Selamat wisuda ya, semoga makin sukses!"
                  className="rounded-xl border-[#dfd5c7] bg-[#f7f1e7] text-[#26221e] text-[14px]"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t border-[#e8dfd2] bg-[#f7f1e7]">
            <Button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] font-semibold text-sm cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Pesan via WhatsApp</span>
              <Send className="w-3.5 h-3.5 ml-0.5 shrink-0" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};