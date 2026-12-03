import { env } from '../config/env';
import type {
  FillerAssetItem,
  FlowerAssetItem,
  KatalogProduct,
  OtherAssetItem,
  WorkshopSession,
  WrappingAssetItem,
} from '../types/api.types';
import { apiClient, ApiClientError } from './apiClient';
import { resolveFrontLayerOpacity } from '../utils/canvasLayerManager';

/**
 * Menormalisasi URL gambar dari API:
 * Jika berupa path relatif (misal "/uploads/flowers/mawar.png"), gabungkan otomatis dengan origin dari env.apiBaseUrl.
 */
function resolveAssetUrl(rawUrl: string): string {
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

async function fetchLiveResource<T>(
  path: string,
  validator: (data: unknown) => T
): Promise<T> {
  const rawData = await apiClient.get<unknown>(path);
  return validator(rawData);
}

async function fetchLiveResourceWithFallback<T>(
  primaryPath: string,
  fallbackPath: string,
  validator: (data: unknown) => T
): Promise<T> {
  try {
    return await fetchLiveResource(primaryPath, validator);
  } catch (err) {
    if (err instanceof ApiClientError && err.httpStatus === 404) {
      return fetchLiveResource(fallbackPath, validator);
    }
    throw err;
  }
}

function validateSimpleAssetArray<
  T extends FlowerAssetItem | FillerAssetItem | OtherAssetItem,
>(rawData: unknown): T[] {
  if (!Array.isArray(rawData)) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  return rawData
    .filter(
      (item): item is T =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as T).id === 'string' &&
        typeof (item as T).name === 'string' &&
        typeof (item as T).imageUrl === 'string'
    )
    .filter((item) => item.isActive !== false)
    .map((item) => ({
      ...item,
      imageUrl: resolveAssetUrl(item.imageUrl),
      thumbnailUrl:
        typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.trim()
          ? resolveAssetUrl(item.thumbnailUrl)
          : null,
      unitPrice:
        typeof item.unitPrice === 'number' && item.unitPrice > 0
          ? item.unitPrice
          : 0,
      defaultHeightPx:
        typeof item.defaultHeightPx === 'number' && item.defaultHeightPx > 40
          ? item.defaultHeightPx
          : 150,
      isActive: true,
    }));
}

function validateFlowersArray(rawData: unknown): FlowerAssetItem[] {
  return validateSimpleAssetArray<FlowerAssetItem>(rawData);
}

function validateFillersArray(rawData: unknown): FillerAssetItem[] {
  return validateSimpleAssetArray<FillerAssetItem>(rawData);
}

function validateOthersArray(rawData: unknown): OtherAssetItem[] {
  return validateSimpleAssetArray<OtherAssetItem>(rawData);
}

function validateWrappingsArray(rawData: unknown): WrappingAssetItem[] {
  if (!Array.isArray(rawData)) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  return rawData
    .filter(
      (item): item is WrappingAssetItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as WrappingAssetItem).id === 'string' &&
        typeof (item as WrappingAssetItem).name === 'string' &&
        typeof (item as WrappingAssetItem).frontImageUrl === 'string' &&
        typeof (item as WrappingAssetItem).backImageUrl === 'string'
    )
    .filter((item) => item.isActive !== false)
    .map((item) => ({
      ...item,
      frontImageUrl: resolveAssetUrl(item.frontImageUrl),
      backImageUrl: resolveAssetUrl(item.backImageUrl),
      frontLayerOpacity: resolveFrontLayerOpacity(item.frontLayerOpacity),
      basePrice:
        typeof item.basePrice === 'number' && item.basePrice > 0
          ? item.basePrice
          : 0,
      defaultHeightPx:
        typeof item.defaultHeightPx === 'number' && item.defaultHeightPx > 80
          ? item.defaultHeightPx
          : 360,
      isActive: true,
    }));
}

function validateCatalogArray(rawData: unknown): KatalogProduct[] {
  if (!Array.isArray(rawData)) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  return rawData
    .filter(
      (item): item is KatalogProduct =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as KatalogProduct).id === 'string' &&
        typeof (item as KatalogProduct).name === 'string' &&
        typeof (item as KatalogProduct).imageUrl === 'string'
    )
    .filter((item) => item.isActive !== false)
    .map((item) => ({
      ...item,
      imageUrl: resolveAssetUrl(item.imageUrl),
      occasion: Array.isArray(item.occasion) ? item.occasion : [],
      tags: Array.isArray(item.tags) ? item.tags : [],
      flowersIncluded: Array.isArray(item.flowersIncluded)
        ? item.flowersIncluded
        : [],
    }));
}

function validateWorkshopsArray(rawData: unknown): WorkshopSession[] {
  if (!Array.isArray(rawData)) {
    throw new ApiClientError(
      'PARSE_ERROR',
      'Permintaan tidak dapat diproses saat ini.',
      undefined,
      false
    );
  }

  return rawData
    .filter(
      (item): item is WorkshopSession =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as WorkshopSession).id === 'string' &&
        typeof (item as WorkshopSession).title === 'string' &&
        typeof (item as WorkshopSession).price === 'number'
    )
    .filter((item) => item.isActive !== false)
    .map((item) => ({
      ...item,
      bannerImageUrl:
        typeof item.bannerImageUrl === 'string' && item.bannerImageUrl.trim()
          ? resolveAssetUrl(item.bannerImageUrl)
          : '',
      includes: Array.isArray(item.includes) ? item.includes : [],
      isActive: true,
    }));
}

/**
 * Service pemuatan aset & data 100% langsung dari Production REST API sesuai `customer_api_spec.md`.
 */
export const assetService = {
  getFlowers(): Promise<FlowerAssetItem[]> {
    return fetchLiveResource('/assets/flowers', validateFlowersArray);
  },

  getFillers(): Promise<FillerAssetItem[]> {
    return fetchLiveResourceWithFallback(
      '/assets/fillers',
      '/admin/assets/fillers',
      validateFillersArray
    );
  },

  getWrappings(): Promise<WrappingAssetItem[]> {
    return fetchLiveResource('/assets/wrappings', validateWrappingsArray);
  },

  getOthers(): Promise<OtherAssetItem[]> {
    return fetchLiveResourceWithFallback(
      '/assets/others',
      '/admin/assets/others',
      validateOthersArray
    );
  },

  getCatalogProducts(): Promise<KatalogProduct[]> {
    return fetchLiveResource('/catalog', validateCatalogArray);
  },

  getWorkshops(): Promise<WorkshopSession[]> {
    return fetchLiveResource('/workshops', validateWorkshopsArray);
  },
};
