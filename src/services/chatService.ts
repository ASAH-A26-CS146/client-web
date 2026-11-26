import type { ChatApiResponse, ChatRequestMessage } from '../types/api.types';
import type { ChatMessage } from '../types/canvas.types';
import { apiClient, ApiClientError } from './apiClient';

const MAX_HISTORY_MESSAGES = 20;
const MAX_MESSAGE_CONTENT_LENGTH = 4000;
const MAX_PROMPT_LENGTH = 2000;

/**
 * Saran pertanyaan awal default sementara sebelum `GET /settings` (`aiAssistantConfig`) dimuat.
 */
export const INITIAL_SUGGESTED_FOLLOW_UPS: string[] = [
  'Rekomendasi buket untuk wisuda',
  'Buket mawar romantis untuk anniversary',
  'Pilihan buket promo terbaik',
  'Rekomendasi buket elegan untuk acara spesial',
];

/**
 * Pesan sambutan awal default sementara sebelum `GET /settings` (`aiAssistantConfig`) dimuat.
 */
export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-ai',
    sender: 'ai',
    text: 'Halo! Saya Bloom AI.\n\nSaya siap membantu merekomendasikan buket dari Katalog maupun memberi ide rangkaian custom sesuai acara dan budget Anda. Pilih pertanyaan di bawah atau tulis pesan Anda:',
    timestamp: 'Baru saja',
    suggestedFollowUps: INITIAL_SUGGESTED_FOLLOW_UPS,
    recommendedProductIds: [],
  },
];

function normalizeChatResponse(data: Partial<ChatApiResponse>): ChatApiResponse {
  if (typeof data.replyText !== 'string' || !data.replyText.trim()) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  return {
    replyText: data.replyText,
    suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
      ? data.suggestedFollowUps
      : [],
    recommendedProductIds: Array.isArray(data.recommendedProductIds)
      ? data.recommendedProductIds
      : [],
    suggestedAction: data.suggestedAction,
  };
}

/**
 * Mengirim percakapan ke `POST /chat` sesuai kontrak `customer_api_spec.md` Section 3.7.
 */
export async function sendChatMessage(
  messages: ChatRequestMessage[],
  prompt: string
): Promise<ChatApiResponse> {
  const cleanPrompt = prompt.trim().slice(0, MAX_PROMPT_LENGTH);
  const trimmedHistory = messages
    .filter((m) => typeof m.content === 'string' && m.content.trim().length > 0)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE_CONTENT_LENGTH),
    }));

  const rawResponse = await apiClient.post<Partial<ChatApiResponse>>('/chat', {
    messages: trimmedHistory,
    prompt: cleanPrompt,
  });

  return normalizeChatResponse(rawResponse);
}

/**
 * Wrapper helper untuk komponen/context yang menyimpan riwayat dalam tipe `ChatMessage[]`.
 */
export async function requestChatBotResponse(
  userMessage: string,
  history: ChatMessage[]
): Promise<ChatApiResponse> {
  const formattedHistory: ChatRequestMessage[] = history
    .filter((m) => typeof m.text === 'string' && m.text.trim().length > 0)
    .map((m) => ({
      role: m.sender === 'ai' ? 'assistant' : 'user',
      content: m.text,
    }));

  return sendChatMessage(formattedHistory, userMessage);
}
