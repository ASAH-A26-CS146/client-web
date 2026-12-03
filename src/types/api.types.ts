export interface ApiResponseEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type ApiErrorCode =
  | 'TIMEOUT'
  | 'NETWORK_OFFLINE'
  | 'SERVER_ERROR'
  | 'CLIENT_ERROR'
  | 'PARSE_ERROR'
  | 'CONFIG_MISSING';

export interface HealthCheckData {
  status: string;
  database: string;
  timestamp: string;
}

export interface StoreProfile {
  brandName: string;
  whatsappNumber: string;
  studioAddress: string;
  operationalHours: string;
}

export interface StorePricingRules {
  baseArrangementFee: number;
  smallScaleMax: number;
  mediumScaleMax: number;
  smallWrappingMultiplier: number;
  mediumWrappingMultiplier: number;
  largeWrappingMultiplier: number;
  priceRangeTolerancePercent: number;
}

export interface AiAssistantConfig {
  welcomeMessage: string;
  defaultSuggestedFollowUps: string[];
}

export interface StoreSettingsData {
  storeProfile: StoreProfile;
  pricingRules: StorePricingRules;
  aiAssistantConfig: AiAssistantConfig;
  updatedAt?: string;
}

export type StoreSettings = StoreSettingsData;

export interface FlowerAssetItem {
  id: string;
  name: string;
  imageUrl: string;
  thumbnailUrl?: string | null;
  unitPrice: number;
  defaultHeightPx?: number;
  isActive: boolean;
  fileName?: string;
  updatedAt?: string;
}

export interface FillerAssetItem {
  id: string;
  name: string;
  imageUrl: string;
  thumbnailUrl?: string | null;
  unitPrice: number;
  defaultHeightPx?: number;
  isActive: boolean;
  fileName?: string;
  updatedAt?: string;
}

export interface OtherAssetItem {
  id: string;
  name: string;
  imageUrl: string;
  thumbnailUrl?: string | null;
  unitPrice: number;
  defaultHeightPx?: number;
  isActive: boolean;
  fileName?: string;
  updatedAt?: string;
}

export interface WrappingAssetItem {
  id: string;
  name: string;
  frontImageUrl: string;
  backImageUrl: string;
  frontLayerOpacity: number;
  basePrice: number;
  isActive: boolean;
  defaultHeightPx?: number;
  updatedAt?: string;
}

export interface KatalogFlowerIncluded {
  name: string;
  quantity: number;
}

export interface KatalogProduct {
  id: string;
  imageUrl: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  currency: string;
  category: string;
  occasion: string[];
  tags: string[];
  flowersIncluded: KatalogFlowerIncluded[];
  wrappingColor: string;
  size: string;
  isActive?: boolean;
  updatedAt?: string;
}

export interface WorkshopSession {
  id: string;
  title: string;
  bannerImageUrl: string;
  description: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  price: number;
  includes: string[];
  isActive: boolean;
  updatedAt?: string;
}

export interface ChatRequestMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatApiResponse {
  replyText: string;
  suggestedFollowUps: string[];
  recommendedProductIds: string[];
  suggestedAction?: {
    label: string;
    routeId: string;
  };
}
