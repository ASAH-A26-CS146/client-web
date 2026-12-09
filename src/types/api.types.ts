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

export type FlowerIncludedItem = KatalogFlowerIncluded;

export interface BuilderPresetItem {
  type: 'flower' | 'filler' | 'other';
  assetId: string;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
}

export interface BuilderPreset {
  wrappingId?: string | null;
  items: BuilderPresetItem[];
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
  builderPreset?: BuilderPreset | null;
  isActive?: boolean;
  updatedAt?: string;
}

export type CatalogProduct = KatalogProduct;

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

export type WrappingAsset = WrappingAssetItem;
export type FillerAsset = FillerAssetItem;
export type OtherAsset = OtherAssetItem;

export interface AiChatSlots {
  acara: string | null;
  anggaran: number | null;
  warna: string | null;
}

export type AiSelectionField = 'acara' | 'anggaran' | 'warna';

export type AiNextAction =
  | 'tanya_acara'
  | 'tanya_anggaran'
  | 'tanya_warna'
  | 'tampilkan_rekomendasi'
  | string;

export interface AiChatRequest {
  message: string;
  slots: AiChatSlots;
  sessionId: string;
  turnCount: number;
}

export interface AiSelectionRequest {
  field: AiSelectionField;
  value: string | number;
  slots: AiChatSlots;
  sessionId: string;
}

export interface AiWhatsappCta {
  enabled: boolean;
  label: string;
  templateMessage?: string;
  prefilledUrl?: string;
}

export interface AiCanvasBuilderInitialConfig {
  occasion?: string | null;
  colorPalette?: string | null;
  maxBudget?: number | null;
  baseProductId?: string | null;
  productName?: string | null;
  builderPreset?: BuilderPreset | null;
}

export interface ChatProductContext {
  id: string;
  name: string;
  category: string;
  price: number;
  discountPrice: number | null;
  occasion: string[];
  wrappingColor: string;
  imageUrl?: string;
}

export type CanvasBuilderInitialConfig = AiCanvasBuilderInitialConfig;

export interface AiCanvasBuilderCta {
  enabled: boolean;
  label: string;
  actionRoute?: string;
  initialConfig?: AiCanvasBuilderInitialConfig;
}

export interface AiCtaPayload {
  whatsapp?: AiWhatsappCta;
  canvasBuilder?: AiCanvasBuilderCta;
}

export interface AiChatResponse {
  replyText: string;
  suggestedFollowUps: string[];
  recommendedProductIds: string[];
  recommendedProducts: KatalogProduct[];
  cta?: AiCtaPayload;
  nextAction?: AiNextAction | null;
  slots: AiChatSlots;
}

export interface AiHealthData {
  status: string;
  model_loaded?: boolean;
  catalog_source?: string;
  catalog_count?: number;
}
