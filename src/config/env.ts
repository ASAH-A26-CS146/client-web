import type { AppEnvConfig } from '../types/canvas.types';

const DEFAULT_PRODUCTION_API_BASE_URL = 'https://apibloom.perdfolio.space/api/v1';
const DEFAULT_APP_PUBLIC_URL = 'https://bloomcraft.perdfolio.space';
const DEFAULT_API_TIMEOUT_MS = 15000;
const MIN_API_TIMEOUT_MS = 1000;
const MAX_API_TIMEOUT_MS = 60000;

export class EnvValidationError extends Error {
  constructor(
    public readonly variableName: string,
    public readonly reason: string
  ) {
    super(`[EnvValidationError] Konfigurasi "${variableName}" tidak valid: ${reason}`);
    this.name = 'EnvValidationError';
  }
}

function readTrimmedEnv(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveAppEnv(mode: string | undefined): AppEnvConfig['appEnv'] {
  if (mode === 'production') return 'production';
  if (mode === 'test') return 'test';
  return 'development';
}

function validateUrlEnv(
  variableName: string,
  rawValue: string | undefined,
  fallbackUrl: string
): string {
  const candidate = rawValue ?? fallbackUrl;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new EnvValidationError(
        variableName,
        `Protokol URL harus "http:" atau "https:", ditemukan "${parsed.protocol}".`
      );
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch (err) {
    if (err instanceof EnvValidationError) {
      throw err;
    }
    throw new EnvValidationError(
      variableName,
      `Nilai "${candidate}" bukan format URL http/https yang valid.`
    );
  }
}

function validateApiBaseUrl(rawValue: string | undefined): string {
  return validateUrlEnv(
    'VITE_API_BASE_URL',
    rawValue,
    DEFAULT_PRODUCTION_API_BASE_URL
  );
}

function validateAppPublicUrl(rawValue: string | undefined): string {
  return validateUrlEnv(
    'VITE_APP_PUBLIC_URL',
    rawValue,
    DEFAULT_APP_PUBLIC_URL
  );
}

function validateApiTimeoutMs(rawValue: string | undefined): number {
  if (!rawValue) {
    return DEFAULT_API_TIMEOUT_MS;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (
    Number.isNaN(parsed) ||
    parsed < MIN_API_TIMEOUT_MS ||
    parsed > MAX_API_TIMEOUT_MS
  ) {
    console.warn(
      `[env] VITE_API_TIMEOUT_MS ("${rawValue}") harus berupa angka antara ${MIN_API_TIMEOUT_MS} dan ${MAX_API_TIMEOUT_MS} ms. Menggunakan default ${DEFAULT_API_TIMEOUT_MS} ms.`
    );
    return DEFAULT_API_TIMEOUT_MS;
  }

  return parsed;
}

function validateEnableMockFallback(
  rawValue: string | undefined,
  isProd: boolean
): boolean {
  // Pada mode produksi, paksa enableMockFallback tetap false
  if (isProd) {
    return false;
  }

  if (!rawValue) {
    return false;
  }

  const normalized = rawValue.toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;

  console.warn(
    `[env] VITE_ENABLE_MOCK_FALLBACK ("${rawValue}") bukan 'true' atau 'false'. Menggunakan default false.`
  );
  return false;
}

export function validateAndLoadEnv(): Readonly<AppEnvConfig> {
  const rawMode = readTrimmedEnv(import.meta.env.MODE);
  const appEnv = resolveAppEnv(rawMode);
  const isDev = Boolean(import.meta.env.DEV) || appEnv === 'development';
  const isProd = Boolean(import.meta.env.PROD) && appEnv === 'production';

  const apiBaseUrl = validateApiBaseUrl(
    readTrimmedEnv(import.meta.env.VITE_API_BASE_URL)
  );
  const appPublicUrl = validateAppPublicUrl(
    readTrimmedEnv(import.meta.env.VITE_APP_PUBLIC_URL)
  );
  const apiTimeoutMs = validateApiTimeoutMs(
    readTrimmedEnv(import.meta.env.VITE_API_TIMEOUT_MS)
  );
  const enableMockFallback = validateEnableMockFallback(
    readTrimmedEnv(import.meta.env.VITE_ENABLE_MOCK_FALLBACK),
    isProd
  );

  const config: AppEnvConfig = {
    appEnv,
    isDev,
    isProd,
    apiBaseUrl,
    apiTimeoutMs,
    enableMockFallback,
    appPublicUrl,
  };

  return Object.freeze(config);
}

/**
 * Single Source of Truth untuk seluruh konfigurasi environment aplikasi.
 */
export const env = validateAndLoadEnv();
