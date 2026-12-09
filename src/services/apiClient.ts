import { env } from '../config/env';
import type { ApiErrorCode, ApiResponseEnvelope } from '../types/api.types';

export type { ApiErrorCode } from '../types/api.types';

export class ApiClientError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly userMessage: string,
    public readonly statusCode?: number,
    public readonly retryable: boolean = true,
    public readonly originalError?: unknown,
    public readonly retryAfterSeconds?: number,
    public readonly responseData?: unknown
  ) {
    super(userMessage);
    this.name = 'ApiClientError';
  }
}

export interface ApiRequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function resolveRequestUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${env.apiBaseUrl}${normalizedPath}`;
}

function extractServerMessage(rawBody: unknown): string | null {
  if (!rawBody || typeof rawBody !== 'object') return null;
  const record = rawBody as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message.trim();
  }
  return null;
}

function extractResponseData(rawBody: unknown): unknown {
  if (!rawBody || typeof rawBody !== 'object') return undefined;
  const record = rawBody as Record<string, unknown>;
  return 'data' in record ? record.data : undefined;
}

function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  const asInt = Number.parseInt(trimmed, 10);
  if (Number.isFinite(asInt) && asInt > 0) {
    return asInt;
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    const diffSec = Math.ceil((parsedDate - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : undefined;
  }
  return undefined;
}

function classifyHttpStatusError(
  statusCode: number,
  rawBody?: unknown,
  retryAfterSeconds?: number
): ApiClientError {
  const serverMessage = extractServerMessage(rawBody);
  const responseData = extractResponseData(rawBody);

  if (statusCode === 429) {
    return new ApiClientError(
      'CLIENT_ERROR',
      serverMessage ??
        'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.',
      statusCode,
      true,
      rawBody,
      retryAfterSeconds,
      responseData
    );
  }

  if (statusCode >= 500) {
    return new ApiClientError(
      'SERVER_ERROR',
      serverMessage ??
        'Layanan sedang mengalami gangguan sementara. Silakan coba beberapa saat lagi.',
      statusCode,
      true,
      rawBody,
      retryAfterSeconds,
      responseData
    );
  }

  if (statusCode === 400 || statusCode === 422) {
    return new ApiClientError(
      'CLIENT_ERROR',
      serverMessage ??
        'Data yang dikirimkan tidak valid. Silakan periksa kembali input Anda.',
      statusCode,
      false,
      rawBody,
      retryAfterSeconds,
      responseData
    );
  }

  return new ApiClientError(
    'CLIENT_ERROR',
    serverMessage ?? 'Permintaan tidak dapat diproses saat ini.',
    statusCode,
    false,
    rawBody,
    retryAfterSeconds,
    responseData
  );
}

function isApiResponseEnvelope<T>(
  payload: unknown
): payload is ApiResponseEnvelope<T> {
  if (payload === null || typeof payload !== 'object') return false;
  const record = payload as Record<string, unknown>;
  return typeof record.success === 'boolean' && 'data' in record;
}

function unwrapResponsePayload<T>(parsedJson: unknown, statusCode: number): T {
  if (parsedJson === null || typeof parsedJson !== 'object') {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      statusCode,
      false
    );
  }

  // Pembongkaran otomatis envelope resmi customer_api_spec.md: { success: true, message, data: T }
  if (isApiResponseEnvelope<T>(parsedJson)) {
    if (!parsedJson.success) {
      throw classifyHttpStatusError(
        statusCode >= 400 ? statusCode : 400,
        parsedJson
      );
    }
    return parsedJson.data;
  }

  const record = parsedJson as Record<string, unknown>;
  if (record.success === false) {
    throw classifyHttpStatusError(
      statusCode >= 400 ? statusCode : 400,
      parsedJson
    );
  }

  return parsedJson as T;
}

async function request<T>(
  method: 'GET' | 'POST',
  pathOrUrl: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiClientError(
      'NETWORK_OFFLINE',
      'Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi.',
      undefined,
      true
    );
  }

  const targetUrl = resolveRequestUrl(pathOrUrl);
  const timeoutMs = options.timeoutMs ?? env.apiTimeoutMs;
  const controller = new AbortController();
  let isTimedOut = false;

  const timeoutId = setTimeout(() => {
    isTimedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    };

    const response = await fetch(targetUrl, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsedJson: unknown = null;

    const retryAfterSeconds = parseRetryAfterSeconds(
      response.headers.get('Retry-After')
    );

    if (rawText.trim().length > 0) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch (parseErr) {
        if (!response.ok) {
          throw classifyHttpStatusError(
            response.status,
            rawText,
            retryAfterSeconds
          );
        }
        throw new ApiClientError(
          'PARSE_ERROR',
          'Permintaan tidak dapat diproses saat ini.',
          response.status,
          false,
          parseErr
        );
      }
    }

    if (!response.ok) {
      throw classifyHttpStatusError(
        response.status,
        parsedJson,
        retryAfterSeconds
      );
    }

    return unwrapResponsePayload<T>(parsedJson, response.status);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (
      isTimedOut ||
      (error instanceof DOMException && error.name === 'AbortError')
    ) {
      throw new ApiClientError(
        'TIMEOUT',
        'Server membutuhkan waktu terlalu lama untuk merespons. Silakan coba lagi.',
        undefined,
        true,
        error
      );
    }

    throw new ApiClientError(
      'NETWORK_OFFLINE',
      'Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi.',
      undefined,
      true,
      error
    );
  } finally {
    clearTimeout(timeoutId);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const apiClient = {
  get<T>(path: string, options?: ApiRequestOptions): Promise<T> {
    return request<T>('GET', path, undefined, options);
  },
  post<T>(path: string, body: unknown, options?: ApiRequestOptions): Promise<T> {
    return request<T>('POST', path, body, options);
  },
};
