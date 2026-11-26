import React, { useEffect, useState } from 'react';
import { Flower2, MessageCircle, Send } from 'lucide-react';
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

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
}) => {
  const { storeSettings } = useCanvasContext();
  const [customerName, setCustomerName] = useState<string>('');
  const [greetingNote, setGreetingNote] = useState<string>('');
  const [isImageError, setIsImageError] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      setIsImageError(false);
    }
  }, [product]);

  if (!product) return null;

  const handleOrderProductViaWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const waUrl = buildKatalogWhatsAppOrderUrl({
      product,
      customerName,
      greetingNote,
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
        className="sm:max-w-2xl p-0"
      >
        <DialogHeader>
          <DialogTitle className="truncate">{product.name}</DialogTitle>
          <DialogDescription className="sr-only">
            Detail komposisi bunga dan pemesanan produk katalog
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleOrderProductViaWhatsApp}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              {/* Product Image */}
              <div className="sm:col-span-5">
                <div className="aspect-[4/5] w-full rounded-md overflow-hidden bg-muted border border-border">
                  {product.imageUrl && !isImageError ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      onError={() => setIsImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Flower2 className="w-8 h-8" />
                    </div>
                  )}
                </div>
              </div>

              {/* Product Details */}
              <div className="sm:col-span-7 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-baseline gap-2.5 tabular-nums">
                    <span className="text-xl font-semibold text-foreground">
                      {formatRupiah(finalPrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatRupiah(product.price)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {product.description}
                  </p>

                  <div className="p-3.5 rounded-lg bg-muted/40 border border-border space-y-2">
                    <div className="text-xs font-medium text-foreground">
                      Komposisi bunga
                    </div>
                    <div className="divide-y divide-border text-xs text-muted-foreground">
                      {product.flowersIncluded.map((fl) => (
                        <div
                          key={fl.name}
                          className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between"
                        >
                          <span>{fl.name}</span>
                          <span className="font-medium text-foreground tabular-nums">
                            {fl.quantity} tangkai
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-md bg-muted/40 border border-border">
                      <div className="text-muted-foreground">Warna wrapping</div>
                      <div className="font-medium text-foreground mt-0.5">
                        {product.wrappingColor}
                      </div>
                    </div>

                    <div className="p-3 rounded-md bg-muted/40 border border-border">
                      <div className="text-muted-foreground">Ukuran buket</div>
                      <div className="font-medium text-foreground mt-0.5">
                        {product.size}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Customer Inputs */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="modal-customer-name"
                  className="block text-xs font-medium text-foreground mb-1"
                >
                  Nama pemesan{' '}
                  <span className="text-muted-foreground">(opsional)</span>
                </label>
                <Input
                  id="modal-customer-name"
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
                  htmlFor="modal-greeting-note"
                  className="block text-xs font-medium text-foreground mb-1"
                >
                  Catatan kartu ucapan{' '}
                  <span className="text-muted-foreground">
                    (opsional, bisa beberapa baris)
                  </span>
                </label>
                <Textarea
                  id="modal-greeting-note"
                  rows={3}
                  value={greetingNote}
                  onChange={(e) => setGreetingNote(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={
                    'Contoh:\nSelamat ulang tahun!\nSemoga selalu bahagia dan sukses selalu.'
                  }
                  className="rounded-md text-[14px]"
                />
              </div>
            </div>
          </div>

          {/* Pinned Footer Primary CTA */}
          <DialogFooter>
            <Button
              type="submit"
              className="w-full h-11 rounded-md font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Pesan via WhatsApp</span>
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
