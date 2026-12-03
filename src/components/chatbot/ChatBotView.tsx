import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Flower2, RotateCcw, Send } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { KatalogProduct } from '../../types/canvas.types';
import {
  buildKatalogWhatsAppOrderUrl,
  formatRupiah,
} from '../../utils/pricePredictor';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

function resolveProductsByIds(
  ids: string[] | undefined,
  catalogProducts: KatalogProduct[]
): KatalogProduct[] {
  if (!ids || ids.length === 0) return [];
  return ids
    .map((id) => catalogProducts.find((p) => p.id === id))
    .filter((p): p is KatalogProduct => Boolean(p));
}

export const ChatBotView: React.FC = () => {
  const {
    catalogProducts,
    chatMessages,
    isChatTyping,
    chatError,
    activeFollowUps,
    sendChatMessage,
    retryLastChatMessage,
    setActiveRoute,
    setSelectedKatalogProduct,
    storeSettings,
  } = useCanvasContext();

  const [inputText, setInputText] = useState('');
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const handleThumbError = (productId: string) => {
    setFailedThumbIds((prev) => ({ ...prev, [productId]: true }));
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatTyping, chatError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isChatTyping) return;
    sendChatMessage(inputText.trim());
    setInputText('');
  };

  const handleDirectWhatsAppOrder = (product: KatalogProduct) => {
    const waUrl = buildKatalogWhatsAppOrderUrl({
      product,
      customerName: '',
      greetingNote: '',
      whatsappNumber: storeSettings?.storeProfile.whatsappNumber,
    });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex-1 w-full h-full min-h-0 flex flex-col bg-transparent text-[#26221e] overflow-hidden select-text">
      {/* Area Pesan yang Bisa Di-scroll */}
      <div className="flex-1 w-full min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Place Pop-Up Lembaran Catatan Konsultasi Tersendiri */}
          <div className="relative -rotate-[0.4deg] rounded-[16px] border border-[#c98b93] bg-[#fffdf9] px-4 py-3.5 sm:px-5 shadow-[0_6px_16px_rgba(94,115,92,0.11),3px_4px_0px_#dfd4c3]">
            {/* Aksen selotip kertas kecil di sudut kanan atas */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-6 h-4 w-12 rotate-3 border border-dashed border-[#c98b93] bg-[#dfb3b8]/45"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#5e735c]" />
                <h1 className="font-display text-base sm:text-lg font-semibold text-[#26221e]">
                  Meja Konsultasi Buket
                </h1>
                <span className="font-hand text-base sm:text-lg text-[#5e735c]">
                  ceritakan acara &amp; warna kesukaanmu
                </span>
              </div>
              <span className="rounded-full border border-dashed border-[#cbbba7] bg-[#f7f1e7] px-2.5 py-0.5 text-[11px] text-[#5c5349]">
                Tangkai kawat • Ukuran • Bujet
              </span>
            </div>
          </div>

          {chatMessages.map((msg) => {
            const isAi = msg.sender === 'ai';
            const recommendedProducts = resolveProductsByIds(
              msg.recommendedProductIds,
              catalogProducts
            );
            const isSingleProduct = recommendedProducts.length === 1;

            return (
              <div key={msg.id} className="w-full space-y-2.5">
                <div
                  className={`flex flex-col ${
                    isAi ? 'items-start' : 'items-end'
                  }`}
                >
                  {isAi && (
                    <div className="flex items-baseline gap-2 mb-1 px-1.5">
                      <span className="font-display text-xs font-semibold text-[#3f523e]">
                        Kembang Berseri
                      </span>
                      <span className="font-hand text-sm text-[#8c5a60]">
                        catatan studio
                      </span>
                    </div>
                  )}

                  {/* Bubble Pesan Lebih Membulat + Efek Mengambang & Membal */}
                  <div
                    className={`relative max-w-[88%] sm:max-w-[75%] px-4 py-3 break-words ${
                      isAi
                        ? 'bubble-chat-studio bg-[#fcf9f4] text-[#26221e] border border-[#cbbba7] shadow-[0_5px_14px_rgba(94,115,92,0.08),2px_3px_0px_#e2d6c5]'
                        : 'bubble-chat-pengunjung bg-[#dfb3b8]/50 text-[#26221e] border border-[#c98b93] shadow-[0_5px_14px_rgba(201,139,147,0.14),2px_3px_0px_#dfd4c3]'
                    }`}
                  >
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>

                    {isAi && msg.suggestedAction && (
                      <div className="mt-3 pt-2.5 border-t border-dashed border-[#dfd5c7]">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveRoute(msg.suggestedAction!.routeId)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] py-1.5 px-3.5 text-xs font-medium text-[#fcf9f4] shadow-[1px_2px_0px_#c98b93] text-left transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          <Flower2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{msg.suggestedAction.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    )}

                    <div
                      className={`text-[10px] mt-1.5 tabular-nums ${
                        isAi
                          ? 'text-[#786c60]'
                          : 'text-[#6e3f46] text-right'
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>

                {/* Mini-Card Rekomendasi Produk Bergaya Bubble Tag */}
                {isAi && recommendedProducts.length > 0 && (
                  <div className="w-full pl-1 sm:pl-2">
                    <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 snap-x w-full">
                      {recommendedProducts.map((prod) => {
                        const finalPrice = prod.discountPrice ?? prod.price;

                        return (
                          <div
                            key={`${msg.id}-${prod.id}`}
                            className={`${
                              isSingleProduct
                                ? 'w-full max-w-[280px]'
                                : 'w-[235px] sm:w-[255px] shrink-0 snap-start'
                            } bubble-chat-kriya min-h-[84px] flex items-center gap-2.5 bg-[#fcf9f4] text-[#26221e] border border-[#cbbba7] rounded-[18px] shadow-[0_4px_12px_rgba(94,115,92,0.08),2px_3px_0px_#dfd4c3] p-2 hover:-translate-y-0.5 hover:border-[#c98b93]`}
                          >
                            {prod.imageUrl && !failedThumbIds[prod.id] ? (
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                loading="lazy"
                                onError={() => handleThumbError(prod.id)}
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] border border-[#e5dccf] object-cover shrink-0 bg-[#f3eadc] cursor-pointer hover:opacity-90 transition"
                              />
                            ) : (
                              <div
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] border border-dashed border-[#cbbba7] shrink-0 bg-[#f3eadc] flex items-center justify-center text-[#5e735c] cursor-pointer"
                              >
                                <Flower2 className="w-5 h-5" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <h4
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="font-display text-xs font-semibold text-[#26221e] line-clamp-1 cursor-pointer hover:text-[#8c5a60]"
                              >
                                {prod.name}
                              </h4>

                              <div className="text-xs font-semibold text-[#3f523e] mt-0.5 tabular-nums">
                                {formatRupiah(finalPrice)}
                              </div>

                              <div className="mt-1.5 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedKatalogProduct(prod)}
                                  className="h-7 px-2.5 rounded-full border border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[11px] font-medium text-[#26221e] transition cursor-pointer"
                                >
                                  Detail
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDirectWhatsAppOrder(prod)}
                                  className="h-7 px-2.5 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[11px] font-medium text-[#fcf9f4] transition cursor-pointer"
                                >
                                  Pesan WA
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Indikator Bubble Sedang Menulis */}
          {isChatTyping && (
            <div className="flex flex-col items-start">
              <span className="font-hand text-base text-[#5e735c] mb-1 px-1.5">
                sedang merangkai saran...
              </span>
              <div className="bubble-chat-studio bg-[#fcf9f4] text-[#5c5349] border border-[#cbbba7] shadow-[0_4px_12px_rgba(94,115,92,0.08),2px_3px_0px_#e2d6c5] px-4 py-3 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5e735c] animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#c98b93] animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#5e735c] animate-bounce" />
              </div>
            </div>
          )}

          {/* Pesan Gangguan Ringkas */}
          {chatError && !isChatTyping && (
            <div className="flex flex-col items-start">
              <span className="font-display text-xs font-semibold text-[#8c5a60] mb-1 px-1.5">
                Kembang Berseri
              </span>
              <div className="bubble-chat-kriya max-w-[88%] sm:max-w-[75%] rounded-[20px] p-3 sm:px-4 sm:py-3 bg-[#fcf9f4] border border-[#c98b93] text-[#26221e] shadow-[2px_3px_0px_#e2d6c5] text-xs sm:text-sm leading-relaxed space-y-2.5">
                <p className="break-words whitespace-pre-wrap">
                  {chatError.userMessage}
                </p>

                {chatError.retryable && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={retryLastChatMessage}
                    className="rounded-full border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] text-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#8c5a60] shrink-0" />
                    <span>Coba lagi</span>
                  </Button>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Area Bawah: Bubble Pertanyaan Lanjutan + Kolom Tulis Pesan */}
      <div className="shrink-0 border-t border-[#dfd5c7] bg-[#f7f1e7] px-4 py-3 sm:px-6 z-20">
        <div className="max-w-3xl mx-auto space-y-2">
          {activeFollowUps.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {activeFollowUps.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={isChatTyping}
                  onClick={() => sendChatMessage(question)}
                  className="shrink-0 max-w-[260px] rounded-full border border-[#cbbba7] bg-[#fcf9f4] hover:border-[#c98b93] hover:bg-[#dfb3b8]/25 hover:-translate-y-0.5 text-left whitespace-normal leading-snug text-xs h-auto py-1.5 px-3.5 font-normal text-[#26221e] shadow-[0_3px_8px_rgba(94,115,92,0.06),1px_2px_0px_#e2d6c5] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-1">
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={inputText}
                maxLength={2000}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!inputText.trim() || isChatTyping) return;
                    sendChatMessage(inputText.trim());
                    setInputText('');
                  }
                }}
                placeholder="Tanya ide buket wisuda, warna kawat, atau bujet..."
                className="flex-1 h-11 px-4 rounded-full border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] placeholder:text-[#85786b] shadow-[0_3px_10px_rgba(94,115,92,0.06),1px_2px_0px_#e2d6c5] text-[14px] focus-visible:ring-[#5e735c]"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isChatTyping}
                aria-label="Kirim pesan"
                className="h-11 min-w-[44px] px-4 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] hover:-translate-y-0.5 text-[#fcf9f4] shadow-[0_4px_10px_rgba(94,115,92,0.18),2px_2px_0px_#c98b93] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none shrink-0 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim</span>
              </button>
            </div>
            {inputText.length >= 1600 && (
              <div className="text-right text-[11px] text-[#786c60] px-2 tabular-nums">
                {inputText.length} / 2000 karakter
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};