import type { HealthCheckData, StoreSettingsData } from '../types/api.types';
import { apiClient, ApiClientError } from './apiClient';

function validateHealthCheck(rawData: unknown): HealthCheckData {
  if (!rawData || typeof rawData !== 'object') {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  const record = rawData as Partial<HealthCheckData>;
  return {
    status: typeof record.status === 'string' ? record.status : 'unknown',
    database: typeof record.database === 'string' ? record.database : 'unknown',
    timestamp:
      typeof record.timestamp === 'string'
        ? record.timestamp
        : new Date().toISOString(),
  };
}

function validateStoreSettings(rawData: unknown): StoreSettingsData {
  if (!rawData || typeof rawData !== 'object') {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  const record = rawData as Partial<StoreSettingsData>;
  const profile = record.storeProfile;
  const pricing = record.pricingRules;
  const ai = record.aiAssistantConfig;

  const cleanWhatsapp =
    typeof profile?.whatsappNumber === 'string' &&
    /^\d{8,15}$/.test(profile.whatsappNumber.trim())
      ? profile.whatsappNumber.trim()
      : '';

  return {
    storeProfile: {
      brandName:
        typeof profile?.brandName === 'string' && profile.brandName.trim()
          ? profile.brandName.trim()
          : 'Bloomcraft AI',
      whatsappNumber: cleanWhatsapp,
      studioAddress:
        typeof profile?.studioAddress === 'string'
          ? profile.studioAddress
          : '',
      operationalHours:
        typeof profile?.operationalHours === 'string'
          ? profile.operationalHours
          : '',
    },
    pricingRules: {
      baseArrangementFee:
        typeof pricing?.baseArrangementFee === 'number' &&
        pricing.baseArrangementFee >= 0
          ? pricing.baseArrangementFee
          : 25000,
      smallScaleMax:
        typeof pricing?.smallScaleMax === 'number' && pricing.smallScaleMax > 0
          ? pricing.smallScaleMax
          : 0.9,
      mediumScaleMax:
        typeof pricing?.mediumScaleMax === 'number' &&
        pricing.mediumScaleMax > 0
          ? pricing.mediumScaleMax
          : 1.18,
      smallWrappingMultiplier:
        typeof pricing?.smallWrappingMultiplier === 'number' &&
        pricing.smallWrappingMultiplier > 0
          ? pricing.smallWrappingMultiplier
          : 0.75,
      mediumWrappingMultiplier:
        typeof pricing?.mediumWrappingMultiplier === 'number' &&
        pricing.mediumWrappingMultiplier > 0
          ? pricing.mediumWrappingMultiplier
          : 1.0,
      largeWrappingMultiplier:
        typeof pricing?.largeWrappingMultiplier === 'number' &&
        pricing.largeWrappingMultiplier > 0
          ? pricing.largeWrappingMultiplier
          : 1.35,
      priceRangeTolerancePercent:
        typeof pricing?.priceRangeTolerancePercent === 'number' &&
        pricing.priceRangeTolerancePercent >= 0
          ? pricing.priceRangeTolerancePercent
          : 5,
    },
    aiAssistantConfig: {
      welcomeMessage:
        typeof ai?.welcomeMessage === 'string' && ai.welcomeMessage.trim()
          ? ai.welcomeMessage.trim()
          : '',
      defaultSuggestedFollowUps: Array.isArray(ai?.defaultSuggestedFollowUps)
        ? ai.defaultSuggestedFollowUps.filter(
            (q): q is string => typeof q === 'string' && q.trim().length > 0
          )
        : [],
    },
    updatedAt:
      typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
  };
}

/**
 * Service konfigurasi toko & status server sesuai `customer_api_spec.md` (`GET /health` & `GET /settings`).
 */
export const storeService = {
  async checkHealth(): Promise<HealthCheckData> {
    const rawData = await apiClient.get<unknown>('/health');
    return validateHealthCheck(rawData);
  },

  async getStoreSettings(): Promise<StoreSettingsData> {
    const rawData = await apiClient.get<unknown>('/settings');
    return validateStoreSettings(rawData);
  },
};
