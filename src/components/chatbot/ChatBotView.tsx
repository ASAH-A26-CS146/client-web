import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flower2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import { MAX_AI_MESSAGE_LENGTH } from '../../services/chatService';
import type { AiSelectionField, KatalogProduct } from '../../types/canvas.types';
import {
  buildKatalogWhatsAppOrderUrl,
  formatRupiah,
} from '../../utils/pricePredictor';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const ACARA_QUICK_OPTIONS = [
  'Wisuda',
  'Ulang Tahun',
  'Anniversary',
  'Valentine',
  'Hari Ibu',
  'Selamat',
];

const ANGGARAN_QUICK_OPTIONS = [
  { label: 'Rp150.000', value: 150000 },
  { label: 'Rp200.000', value: 200000 },
  { label: 'Rp300.000', value: 300000 },
  { label: 'Rp500.000', value: 500000 },
];

const WARNA_QUICK_OPTIONS = [
  'Pastel',
  'Cerah',
  'Merah',
  'Putih/Netral',
  'Biru',
];

interface DragScrollState {
  isPointerDown: boolean;
  startX: number;
  startScrollLeft: number;
  didDrag: boolean;
}

function createInitialDragState(): DragScrollState {
  return {
    isPointerDown: false,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
  };
}

function resolveProductsByIds(
  ids: string[] | undefined,
  catalogProducts: KatalogProduct[]
): KatalogProduct[] {
  if (!ids || ids.length === 0) return [];
  return ids
    .map((id) => catalogProducts.find((p) => p.id === id))
    .filter((p): p is KatalogProduct => Boolean(p));
}

function getQuickSlotConfig(nextAction: string | null): {
  field: AiSelectionField;
  title: string;
  options: Array<{ label: string; value: string | number }>;
} | null {
  if (nextAction === 'tanya_acara') {
    return {
      field: 'acara',
      title: 'Pilih acara cepat:',
      options: ACARA_QUICK_OPTIONS.map((label) => ({ label, value: label })),
    };
  }
  if (nextAction === 'tanya_anggaran') {
    return {
      field: 'anggaran',
      title: 'Pilih perkiraan budget:',
      options: ANGGARAN_QUICK_OPTIONS,
    };
  }
  if (nextAction === 'tanya_warna') {
    return {
      field: 'warna',
      title: 'Pilih nuansa warna:',
      options: WARNA_QUICK_OPTIONS.map((label) => ({ label, value: label })),
    };
  }
  return null;
}

export const ChatBotView: React.FC = () => {
  const {
    catalogProducts,
    chatMessages,
    chatSlots,
    chatNextAction,
    chatProductContext,
    setChatProductContext,
    isChatTyping,
    chatError,
    activeFollowUps,
    sendChatMessage,
    sendChatSelection,
    retryLastChatMessage,
    resetChatMessages,
    setActiveRoute,
    openCanvasBuilderFromAi,
    setSelectedKatalogProduct,
    storeSettings,
  } = useCanvasContext();

  const [inputText, setInputText] = useState('');
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Drag-to-scroll untuk baris follow-up chips
  const followUpRowRef = useRef<HTMLDivElement | null>(null);
  const followUpDragRef = useRef<DragScrollState>(createInitialDragState());

  // Drag-to-scroll untuk tiap baris mini-card rekomendasi produk (per pesan AI)
  const recommendedRowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const recommendedDragRefs = useRef<Record<string, DragScrollState>>({});

  const getRecommendedDragState = (key: string): DragScrollState => {
    if (!recommendedDragRefs.current[key]) {
      recommendedDragRefs.current[key] = createInitialDragState();
    }
    return recommendedDragRefs.current[key];
  };

  const handleThumbError = (productId: string) => {
    setFailedThumbIds((prev) => ({ ...prev, [productId]: true }));
  };

  // Hitung mundur otomatis untuk error 429 (Rate Limit dengan header Retry-After)
  useEffect(() => {
    if (chatError?.statusCode === 429) {
      setRetryCountdown(chatError.retryAfterSeconds ?? 15);
    } else {
      setRetryCountdown(0);
    }
  }, [chatError]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCountdown]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatTyping, chatError, chatNextAction]);

  const handleRowPointerDown = (
    el: HTMLDivElement | null,
    state: DragScrollState,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!el) return;
    state.isPointerDown = true;
    state.startX = e.clientX;
    state.startScrollLeft = el.scrollLeft;
    state.didDrag = false;
  };

  const handleRowPointerMove = (
    el: HTMLDivElement | null,
    state: DragScrollState,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!el || !state.isPointerDown) return;
    const deltaX = e.clientX - state.startX;
    if (Math.abs(deltaX) > 5) {
      state.didDrag = true;
      el.scrollLeft = state.startScrollLeft - deltaX;
    }
  };

  const endRowDrag = (state: DragScrollState) => {
    state.isPointerDown = false;
    window.requestAnimationFrame(() => {
      state.didDrag = false;
    });
  };

  const handleRowWheel = (
    el: HTMLDivElement | null,
    e: React.WheelEvent<HTMLDivElement>
  ) => {
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  const isRateLimited = chatError?.statusCode === 429 && retryCountdown > 0;
  const quickSlotConfig = getQuickSlotConfig(chatNextAction);

  const storeWhatsappFallbackUrl = storeSettings?.storeProfile.whatsappNumber
    ? `https://wa.me/${storeSettings.storeProfile.whatsappNumber}?text=${encodeURIComponent(
        'Halo Bloomcraft! Saya ingin berkonsultasi mengenai pemesanan buket bunga.'
      )}`
    : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isChatTyping || isRateLimited) return;
    sendChatMessage(inputText.trim().slice(0, MAX_AI_MESSAGE_LENGTH));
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

  const hasActiveSlots = Boolean(
    chatSlots.acara || chatSlots.anggaran !== null || chatSlots.warna
  );

  return (
    <div className="flex-1 w-full h-full min-h-0 flex flex-col bg-transparent text-[#26221e] overflow-hidden select-text">
      {/* Area Pesan yang Bisa Di-scroll */}
      <div className="flex-1 w-full min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Lembaran Catatan Konsultasi + Status Slot Aktif */}
          <div className="relative -rotate-[0.4deg] rounded-[16px] border border-[#c98b93] bg-[#fffdf9] px-4 py-3.5 sm:px-5 shadow-[0_6px_16px_rgba(94,115,92,0.11),3px_4px_0px_#dfd4c3]">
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

              <button
                type="button"
                onClick={resetChatMessages}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] px-2.5 py-1 text-[11px] font-medium text-[#5c5349] hover:text-[#26221e] transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#5e735c]" />
                <span>Mulai Ulang</span>
              </button>
            </div>

            {hasActiveSlots && (
              <div className="mt-2.5 pt-2 border-t border-dashed border-[#e5dccf] flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#5c5349] font-medium">Preferensi:</span>
                {chatSlots.acara && (
                  <span className="rounded-full border border-[#cbbba7] bg-[#f7f1e7] px-2.5 py-0.5 text-[#26221e]">
                    Acara: <strong>{chatSlots.acara}</strong>
                  </span>
                )}
                {chatSlots.anggaran !== null && (
                  <span className="rounded-full border border-[#cbbba7] bg-[#f7f1e7] px-2.5 py-0.5 text-[#26221e] tabular-nums">
                    Budget: <strong>{formatRupiah(chatSlots.anggaran)}</strong>
                  </span>
                )}
                {chatSlots.warna && (
                  <span className="rounded-full border border-[#cbbba7] bg-[#f7f1e7] px-2.5 py-0.5 text-[#26221e]">
                    Warna: <strong>{chatSlots.warna}</strong>
                  </span>
                )}
              </div>
            )}

            {/* Kartu/Chip Konteks Produk Katalog yang Sedang Dikonsultasikan */}
            {chatProductContext && (
              <div className="mt-2.5 pt-2.5 border-t border-dashed border-[#e5dccf] flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {chatProductContext.imageUrl ? (
                    <img
                      src={chatProductContext.imageUrl}
                      alt={chatProductContext.name}
                      draggable={false}
                      className="w-10 h-10 rounded-lg border border-[#dfd5c7] object-cover shrink-0 bg-[#f3eadc]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg border border-dashed border-[#cbbba7] bg-[#f3eadc] flex items-center justify-center text-[#5e735c] shrink-0">
                      <Flower2 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-[#8c5a60]">
                      Produk yang sedang ditanyakan
                    </div>
                    <div className="text-xs font-semibold text-[#26221e] truncate">
                      {chatProductContext.name}
                    </div>
                    <div className="text-[11px] text-[#5c5349] tabular-nums truncate">
                      {formatRupiah(
                        chatProductContext.discountPrice ?? chatProductContext.price
                      )}
                      {chatProductContext.category
                        ? ` · ${chatProductContext.category}`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setChatProductContext(null)}
                  aria-label="Hapus konteks produk"
                  title="Hapus konteks produk"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#5c5349] hover:text-[#26221e] hover:bg-[#efe6d8] shrink-0 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {chatMessages.map((msg) => {
            const isAi = msg.sender === 'ai';
            const recommendedProducts =
              msg.recommendedProducts && msg.recommendedProducts.length > 0
                ? msg.recommendedProducts
                : resolveProductsByIds(msg.recommendedProductIds, catalogProducts);
            const isSingleProduct = recommendedProducts.length === 1;
            const hasWhatsappCta = Boolean(
              msg.cta?.whatsapp?.enabled && msg.cta.whatsapp.prefilledUrl
            );
            const hasBuilderCta = Boolean(msg.cta?.canvasBuilder?.enabled);
            const recDragState = getRecommendedDragState(msg.id);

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
                        {storeSettings?.storeProfile.brandName || 'Bloom AI'}
                      </span>
                      <span className="font-hand text-sm text-[#8c5a60]">
                        catatan studio
                      </span>
                    </div>
                  )}

                  {/* Bubble Pesan */}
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

                    {/* CTA Dinamis dari Gateway AI (WhatsApp & 2D Bouquet Builder) */}
                    {isAi && (hasWhatsappCta || hasBuilderCta) && (
                      <div className="mt-3 pt-2.5 border-t border-dashed border-[#dfd5c7] flex flex-wrap gap-2">
                        {hasWhatsappCta && (
                          <a
                            href={msg.cta!.whatsapp!.prefilledUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] py-1.5 px-3.5 text-xs font-medium text-[#fcf9f4] shadow-[1px_2px_0px_#c98b93] transition-all hover:-translate-y-0.5 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {msg.cta!.whatsapp!.label ||
                                'Pesan Langsung via WhatsApp'}
                            </span>
                          </a>
                        )}

                        {hasBuilderCta && (
                          <button
                            type="button"
                            onClick={() =>
                              openCanvasBuilderFromAi(
                                msg.cta!.canvasBuilder!.initialConfig
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#c98b93] bg-[#dfb3b8]/50 hover:bg-[#dfb3b8]/75 py-1.5 px-3.5 text-xs font-medium text-[#26221e] shadow-[1px_2px_0px_#dfd4c3] transition-all hover:-translate-y-0.5 cursor-pointer"
                          >
                            <Flower2 className="w-3.5 h-3.5 text-[#6e3f46] shrink-0" />
                            <span>
                              {msg.cta!.canvasBuilder!.label ||
                                'Kustomisasi di 2D Bouquet Builder'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Legacy suggestedAction fallback */}
                    {isAi && !hasBuilderCta && msg.suggestedAction && (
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

                {/* Mini-Card Rekomendasi Produk Langsung dari data.recommendedProducts - Drag & Wheel Friendly */}
                {isAi && recommendedProducts.length > 0 && (
                  <div className="w-full pl-1 sm:pl-2">
                    <div
                      ref={(el) => {
                        recommendedRowRefs.current[msg.id] = el;
                      }}
                      onPointerDown={(e) =>
                        handleRowPointerDown(
                          recommendedRowRefs.current[msg.id],
                          recDragState,
                          e
                        )
                      }
                      onPointerMove={(e) =>
                        handleRowPointerMove(
                          recommendedRowRefs.current[msg.id],
                          recDragState,
                          e
                        )
                      }
                      onPointerUp={() => endRowDrag(recDragState)}
                      onPointerCancel={() => endRowDrag(recDragState)}
                      onWheel={(e) =>
                        handleRowWheel(recommendedRowRefs.current[msg.id], e)
                      }
                      onClickCapture={(e) => {
                        if (recDragState.didDrag) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                      className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 w-full select-none cursor-grab active:cursor-grabbing"
                    >
                      {recommendedProducts.map((prod) => {
                        const hasDiscount =
                          typeof prod.discountPrice === 'number' &&
                          prod.discountPrice > 0 &&
                          prod.discountPrice < prod.price;
                        const finalPrice = hasDiscount
                          ? prod.discountPrice!
                          : prod.price;

                        return (
                          <div
                            key={`${msg.id}-${prod.id}`}
                            className={`${
                              isSingleProduct
                                ? 'w-full max-w-[290px]'
                                : 'w-[240px] sm:w-[260px] shrink-0'
                            } bubble-chat-kriya min-h-[84px] flex items-center gap-2.5 bg-[#fcf9f4] text-[#26221e] border border-[#cbbba7] rounded-[18px] shadow-[0_4px_12px_rgba(94,115,92,0.08),2px_3px_0px_#dfd4c3] p-2 hover:-translate-y-0.5 hover:border-[#c98b93] transition-transform`}
                          >
                            {prod.imageUrl && !failedThumbIds[prod.id] ? (
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                loading="lazy"
                                draggable={false}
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

                              <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                                <span className="text-xs font-semibold text-[#3f523e]">
                                  {formatRupiah(finalPrice)}
                                </span>
                                {hasDiscount && (
                                  <span className="text-[10px] text-[#8c8074] line-through">
                                    {formatRupiah(prod.price)}
                                  </span>
                                )}
                              </div>

                              <div className="mt-1.5 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  draggable={false}
                                  onClick={() => setSelectedKatalogProduct(prod)}
                                  className="h-7 px-2.5 rounded-full border border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[11px] font-medium text-[#26221e] transition cursor-pointer"
                                >
                                  Detail
                                </button>

                                <button
                                  type="button"
                                  draggable={false}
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

          {/* Penanganan Error (422, 429 + Countdown, 503 + Fallback WhatsApp) */}
          {chatError && !isChatTyping && (
            <div className="flex flex-col items-start">
              <span className="font-display text-xs font-semibold text-[#8c5a60] mb-1 px-1.5">
                {storeSettings?.storeProfile.brandName || 'Bloom AI'}
              </span>
              <div className="bubble-chat-kriya max-w-[88%] sm:max-w-[75%] rounded-[20px] p-3 sm:px-4 sm:py-3 bg-[#fcf9f4] border border-[#c98b93] text-[#26221e] shadow-[2px_3px_0px_#e2d6c5] text-xs sm:text-sm leading-relaxed space-y-2.5">
                <p className="break-words whitespace-pre-wrap">
                  {chatError.userMessage}
                </p>

                {isRateLimited && (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#c98b93] bg-[#dfb3b8]/25 px-3 py-1 text-xs font-medium text-[#6e3f46] tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Tunggu {retryCountdown} detik sebelum mencoba lagi</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {chatError.retryable && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isRateLimited}
                      onClick={retryLastChatMessage}
                      className="rounded-full border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] text-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#8c5a60] shrink-0" />
                      <span>
                        {isRateLimited
                          ? `Coba lagi (${retryCountdown}d)`
                          : 'Coba lagi'}
                      </span>
                    </Button>
                  )}

                  {(chatError.statusCode === 503 ||
                    chatError.statusCode === 429) &&
                    (chatError.fallbackWhatsappUrl ||
                      storeWhatsappFallbackUrl) && (
                      <a
                        href={
                          chatError.fallbackWhatsappUrl ||
                          storeWhatsappFallbackUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] text-xs font-medium transition cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {chatError.fallbackWhatsappLabel ||
                            'Hubungi via WhatsApp'}
                        </span>
                      </a>
                    )}
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Area Bawah: Quick-Pick Slot (nextAction), Follow-Up Chips, & Input Guard 300 Karakter */}
      <div className="shrink-0 border-t border-[#dfd5c7] bg-[#f7f1e7] px-4 py-3 sm:px-6 z-20">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* Quick-Pick Slot Buttons (POST /api/v1/ai/selection - Respon Instan) */}
          {quickSlotConfig && !isChatTyping && (
            <div className="rounded-[12px] border border-dashed border-[#c98b93] bg-[#fcf9f4] px-3 py-2 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6e3f46]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{quickSlotConfig.title}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickSlotConfig.options.map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={isChatTyping || isRateLimited}
                    onClick={() =>
                      sendChatSelection(
                        quickSlotConfig.field,
                        opt.value,
                        opt.label
                      )
                    }
                    className="rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] text-[#fcf9f4] text-xs font-medium px-3 py-1 shadow-[1px_2px_0px_#c98b93] disabled:opacity-45 transition-all hover:-translate-y-0.5 cursor-pointer tabular-nums"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick-Reply Follow-Up Chips (POST /api/v1/ai/chat) - Drag & Wheel Friendly */}
          {activeFollowUps.length > 0 && (
            <div
              ref={followUpRowRef}
              onPointerDown={(e) =>
                handleRowPointerDown(
                  followUpRowRef.current,
                  followUpDragRef.current,
                  e
                )
              }
              onPointerMove={(e) =>
                handleRowPointerMove(
                  followUpRowRef.current,
                  followUpDragRef.current,
                  e
                )
              }
              onPointerUp={() => endRowDrag(followUpDragRef.current)}
              onPointerCancel={() => endRowDrag(followUpDragRef.current)}
              onWheel={(e) => handleRowWheel(followUpRowRef.current, e)}
              onClickCapture={(e) => {
                if (followUpDragRef.current.didDrag) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              className="flex gap-2 overflow-x-auto no-scrollbar py-1 select-none cursor-grab active:cursor-grabbing"
            >
              {activeFollowUps.map((question) => (
                <button
                  key={question}
                  type="button"
                  draggable={false}
                  disabled={isChatTyping || isRateLimited}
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
                maxLength={MAX_AI_MESSAGE_LENGTH}
                disabled={isRateLimited}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!inputText.trim() || isChatTyping || isRateLimited) {
                      return;
                    }
                    sendChatMessage(
                      inputText.trim().slice(0, MAX_AI_MESSAGE_LENGTH)
                    );
                    setInputText('');
                  }
                }}
                placeholder="Tanya ide buket wisuda, warna, atau budget..."
                className="flex-1 h-11 px-4 rounded-full border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] placeholder:text-[#85786b] shadow-[0_3px_10px_rgba(94,115,92,0.06),1px_2px_0px_#e2d6c5] text-[14px] focus-visible:ring-[#5e735c]"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isChatTyping || isRateLimited}
                aria-label="Kirim pesan"
                className="h-11 min-w-[44px] px-4 rounded-full border border-[#3f523e] bg-[#5e735c] hover:bg-[#4e614c] hover:-translate-y-0.5 text-[#fcf9f4] shadow-[0_4px_10px_rgba(94,115,92,0.18),2px_2px_0px_#c98b93] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none shrink-0 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim</span>
              </button>
            </div>
            <div className="flex items-center justify-end px-2">
              <span
                className={`text-[11px] tabular-nums ${
                  inputText.length >= MAX_AI_MESSAGE_LENGTH - 20
                    ? 'font-medium text-[#8c5a60]'
                    : 'text-[#786c60]'
                }`}
              >
                {inputText.length}/{MAX_AI_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};