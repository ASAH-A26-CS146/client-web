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
    <div className="flex-1 w-full h-full min-h-0 flex flex-col bg-transparent text-foreground overflow-hidden select-text">
      {/* Scrollable Message Bubbles Area */}
      <div className="flex-1 w-full min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {chatMessages.map((msg) => {
            const isAi = msg.sender === 'ai';
            const recommendedProducts = resolveProductsByIds(
              msg.recommendedProductIds,
              catalogProducts
            );
            const isSingleProduct = recommendedProducts.length === 1;

            return (
              <div key={msg.id} className="w-full space-y-2">
                <div
                  className={`flex flex-col ${
                    isAi ? 'items-start' : 'items-end'
                  }`}
                >
                  {isAi && (
                    <span className="text-xs font-medium text-muted-foreground mb-1 px-0.5">
                      Bloom AI
                    </span>
                  )}

                  {/* Primary Message Bubble (Crisp rounded-lg, Zero Truncation, 100% Theme Adaptive) */}
                  <div
                    className={`max-w-[88%] sm:max-w-[75%] rounded-lg px-4 py-3 break-words ${
                      isAi
                        ? 'bg-card text-card-foreground border border-border shadow-2xs'
                        : 'bg-[#ec4899] dark:bg-[#f472b6] text-white dark:text-[#180814] shadow-xs'
                    }`}
                  >
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>

                    {isAi && msg.suggestedAction && (
                      <div className="mt-3 pt-2.5 border-t border-border">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setActiveRoute(msg.suggestedAction!.routeId)
                          }
                          className="h-auto py-1.5 px-3 rounded-md text-xs text-left whitespace-normal"
                        >
                          <Flower2 className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{msg.suggestedAction.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </Button>
                      </div>
                    )}

                    <div
                      className={`text-[10px] mt-1.5 tabular-nums ${
                        isAi
                          ? 'text-muted-foreground'
                          : 'text-white/80 dark:text-[#180814]/75 text-right'
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>

                {/* Compact Horizontal Inline Product Mini-Cards (~76-88px, rounded-lg) */}
                {isAi && recommendedProducts.length > 0 && (
                  <div className="w-full">
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x w-full">
                      {recommendedProducts.map((prod) => {
                        const finalPrice = prod.discountPrice ?? prod.price;

                        return (
                          <div
                            key={`${msg.id}-${prod.id}`}
                            className={`${
                              isSingleProduct
                                ? 'w-full max-w-[260px]'
                                : 'w-[225px] sm:w-[245px] shrink-0 snap-start'
                            } h-20 flex items-center gap-2.5 bg-card text-card-foreground border border-border rounded-lg shadow-xs p-2 transition`}
                          >
                            {prod.imageUrl && !failedThumbIds[prod.id] ? (
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                loading="lazy"
                                onError={() => handleThumbError(prod.id)}
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-md object-cover shrink-0 bg-muted cursor-pointer hover:opacity-90 transition"
                              />
                            ) : (
                              <div
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-md shrink-0 bg-muted flex items-center justify-center text-muted-foreground cursor-pointer"
                              >
                                <Flower2 className="w-5 h-5" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <h4
                                onClick={() => setSelectedKatalogProduct(prod)}
                                className="text-xs font-medium text-foreground line-clamp-1 cursor-pointer hover:text-primary"
                              >
                                {prod.name}
                              </h4>

                              <div className="text-xs font-semibold text-muted-foreground mt-0.5 tabular-nums">
                                {formatRupiah(finalPrice)}
                              </div>

                              <div className="mt-1.5 flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setSelectedKatalogProduct(prod)}
                                  className="h-7 px-2.5 rounded-md text-xs"
                                >
                                  Detail
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handleDirectWhatsAppOrder(prod)}
                                  className="h-7 px-2.5 rounded-md text-xs"
                                >
                                  Pesan
                                </Button>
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

          {/* 3-Dot Typing Animation Indicator */}
          {isChatTyping && (
            <div className="flex flex-col items-start">
              <span className="text-xs font-medium text-muted-foreground mb-1 px-0.5">
                Bloom AI
              </span>
              <div className="bg-card text-muted-foreground border border-border rounded-lg shadow-2xs px-4 py-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#ec4899] dark:bg-[#f472b6] animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-[#ec4899] dark:bg-[#f472b6] animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-[#ec4899] dark:bg-[#f472b6] animate-bounce" />
              </div>
            </div>
          )}

          {/* Calm Error Card */}
          {chatError && !isChatTyping && (
            <div className="flex flex-col items-start">
              <span className="text-xs font-medium text-muted-foreground mb-1 px-0.5">
                Bloom AI
              </span>
              <div className="max-w-[88%] sm:max-w-[75%] rounded-lg p-3 sm:px-4 sm:py-3 bg-destructive/10 border border-destructive/30 text-foreground shadow-2xs text-xs sm:text-sm leading-relaxed space-y-2.5">
                <p className="break-words whitespace-pre-wrap">
                  {chatError.userMessage}
                </p>

                {chatError.retryable && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={retryLastChatMessage}
                    className="rounded-md text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-destructive shrink-0" />
                    <span>Coba lagi</span>
                  </Button>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Area: Dynamic Follow-Up Chips (shadcn Button outline rounded-md) + Adaptive Input Dock */}
      <div className="shrink-0 border-t border-border bg-background/95 backdrop-blur-sm px-4 py-3 sm:px-6 z-20">
        <div className="max-w-3xl mx-auto space-y-2">
          {activeFollowUps.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {activeFollowUps.map((question) => (
                <Button
                  key={question}
                  type="button"
                  variant="outline"
                  disabled={isChatTyping}
                  onClick={() => sendChatMessage(question)}
                  className="shrink-0 max-w-[260px] text-left whitespace-normal leading-snug text-xs h-auto py-2 px-3 rounded-md font-normal bg-card hover:bg-muted text-foreground border-border shadow-2xs"
                >
                  {question}
                </Button>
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
                placeholder="Tulis pertanyaan Anda..."
                className="flex-1 h-11 px-3.5 rounded-md bg-card text-foreground border-input placeholder:text-muted-foreground shadow-2xs text-[14px]"
              />
              <Button
                type="submit"
                disabled={!inputText.trim() || isChatTyping}
                aria-label="Kirim pesan"
                className="h-11 min-w-[44px] px-4 rounded-md text-xs shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim</span>
              </Button>
            </div>
            {inputText.length >= 1600 && (
              <div className="text-right text-[11px] text-muted-foreground px-1 tabular-nums">
                {inputText.length} / 2000 karakter
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
