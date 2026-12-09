import { env } from '../config/env';
import type {
  AiChatRequest,
  AiChatResponse,
  AiChatSlots,
  AiHealthData,
  AiSelectionRequest,
  KatalogProduct,
} from '../types/api.types';
import type { ChatMessage } from '../types/canvas.types';
import { apiClient, ApiClientError } from './apiClient';
import { normalizeBuilderPreset } from './assetService';

export const MAX_AI_MESSAGE_LENGTH = 300;

/**
 * Saran pertanyaan awal default sementara sebelum `GET /settings` (`aiAssistantConfig`) dimuat.
 */
export const INITIAL_SUGGESTED_FOLLOW_UPS: string[] = [
  'Rekomendasi buket untuk wisuda',
  'Buket mawar romantis untuk anniversary',
  'Buket pastel budget 200rb',
  'Rekomendasi buket elegan untuk acara spesial',
];

/**
 * Pesan sambutan awal default sementara sebelum `GET /settings` (`aiAssistantConfig`) dimuat.
 */
export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-ai',
    sender: 'ai',
    text: 'Halo! Saya Bloom AI.\n\nSaya siap membantu merekomendasikan buket dari Katalog maupun memberi ide rangkaian custom sesuai acara, warna, dan budget Anda. Pilih pertanyaan di bawah atau tulis pesan Anda:',
    timestamp: 'Baru saja',
    suggestedFollowUps: INITIAL_SUGGESTED_FOLLOW_UPS,
    recommendedProductIds: [],
    recommendedProducts: [],
  },
];

export function createEmptyAiSlots(): AiChatSlots {
  return {
    acara: null,
    anggaran: null,
    warna: null,
  };
}

export function generateChatSessionId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveProductImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }

  try {
    const apiOrigin = new URL(env.apiBaseUrl).origin;
    return new URL(trimmed, apiOrigin).toString();
  } catch {
    return trimmed;
  }
}

function normalizeRecommendedProducts(rawProducts: unknown): KatalogProduct[] {
  if (!Array.isArray(rawProducts)) return [];
  return rawProducts
    .filter(
      (item): item is KatalogProduct =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as KatalogProduct).id === 'string' &&
        typeof (item as KatalogProduct).name === 'string'
    )
    .map((item) => ({
      ...item,
      imageUrl:
        typeof item.imageUrl === 'string'
          ? resolveProductImageUrl(item.imageUrl)
          : '',
      shortDescription:
        typeof item.shortDescription === 'string' ? item.shortDescription : '',
      description: typeof item.description === 'string' ? item.description : '',
      price: typeof item.price === 'number' ? item.price : 0,
      discountPrice:
        typeof item.discountPrice === 'number' ? item.discountPrice : null,
      currency: typeof item.currency === 'string' ? item.currency : 'IDR',
      category: typeof item.category === 'string' ? item.category : '',
      occasion: Array.isArray(item.occasion) ? item.occasion : [],
      tags: Array.isArray(item.tags) ? item.tags : [],
      flowersIncluded: Array.isArray(item.flowersIncluded)
        ? item.flowersIncluded
        : [],
      wrappingColor:
        typeof item.wrappingColor === 'string' ? item.wrappingColor : '',
      size: typeof item.size === 'string' ? item.size : '',
      builderPreset: normalizeBuilderPreset(item.builderPreset),
    }));
}

function normalizeSlots(
  rawSlots: unknown,
  fallback: AiChatSlots
): AiChatSlots {
  if (!rawSlots || typeof rawSlots !== 'object') {
    return { ...fallback };
  }
  const record = rawSlots as Partial<AiChatSlots>;
  return {
    acara:
      typeof record.acara === 'string' && record.acara.trim()
        ? record.acara.trim()
        : null,
    anggaran:
      typeof record.anggaran === 'number' && Number.isFinite(record.anggaran)
        ? record.anggaran
        : null,
    warna:
      typeof record.warna === 'string' && record.warna.trim()
        ? record.warna.trim()
        : null,
  };
}

function normalizeAiChatResponse(
  data: Partial<AiChatResponse>,
  fallbackSlots: AiChatSlots
): AiChatResponse {
  if (typeof data.replyText !== 'string' || !data.replyText.trim()) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  const normalizedCta = data.cta
    ? {
        ...data.cta,
        canvasBuilder: data.cta.canvasBuilder
          ? {
              ...data.cta.canvasBuilder,
              initialConfig: data.cta.canvasBuilder.initialConfig
                ? {
                    ...data.cta.canvasBuilder.initialConfig,
                    builderPreset: normalizeBuilderPreset(
                      data.cta.canvasBuilder.initialConfig.builderPreset
                    ),
                  }
                : undefined,
            }
          : undefined,
      }
    : undefined;

  return {
    replyText: data.replyText,
    suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
      ? data.suggestedFollowUps.filter(
          (item): item is string =>
            typeof item === 'string' && item.trim().length > 0
        )
      : [],
    recommendedProductIds: Array.isArray(data.recommendedProductIds)
      ? data.recommendedProductIds.filter(
          (id): id is string => typeof id === 'string' && id.trim().length > 0
        )
      : [],
    recommendedProducts: normalizeRecommendedProducts(data.recommendedProducts),
    cta: normalizedCta,
    nextAction:
      typeof data.nextAction === 'string' && data.nextAction.trim()
        ? data.nextAction.trim()
        : null,
    slots: normalizeSlots(data.slots, fallbackSlots),
  };
}

/**
 * Mengirim pesan teks bebas ke gateway baru `POST /api/v1/ai/chat`.
 */
export async function sendAiChatMessage(
  payload: AiChatRequest
): Promise<AiChatResponse> {
  const cleanMessage = payload.message.trim().slice(0, MAX_AI_MESSAGE_LENGTH);

  const rawResponse = await apiClient.post<Partial<AiChatResponse>>(
    '/ai/chat',
    {
      message: cleanMessage,
      slots: payload.slots,
      sessionId: payload.sessionId,
      turnCount: Math.max(0, Math.floor(payload.turnCount)),
    }
  );

  return normalizeAiChatResponse(rawResponse, payload.slots);
}

/**
 * Mengirim pilihan quick-pick slot instan ke `POST /api/v1/ai/selection` tanpa memanggil Gemini.
 */
export async function sendAiSelection(
  payload: AiSelectionRequest
): Promise<AiChatResponse> {
  const rawResponse = await apiClient.post<Partial<AiChatResponse>>(
    '/ai/selection',
    {
      field: payload.field,
      value: payload.value,
      slots: payload.slots,
      sessionId: payload.sessionId,
    }
  );

  return normalizeAiChatResponse(rawResponse, payload.slots);
}

/**
 * Memeriksa status kesehatan gateway AI (`GET /api/v1/ai/health`).
 */
export async function checkAiHealth(): Promise<AiHealthData> {
  return apiClient.get<AiHealthData>('/ai/health');
}
