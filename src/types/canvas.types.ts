import type { Canvas, FabricObject } from 'fabric';
import type { LucideIcon } from 'lucide-react';
import type {
  AiAssistantConfig,
  ApiErrorCode,
  ApiResponseEnvelope,
  ChatApiResponse,
  ChatRequestMessage,
  FlowerAssetItem,
  HealthCheckData,
  KatalogFlowerIncluded,
  KatalogProduct,
  StorePricingRules,
  StoreProfile,
  StoreSettings,
  StoreSettingsData,
  WorkshopSession,
  WrappingAssetItem,
} from './api.types';

export type {
  AiAssistantConfig,
  ApiErrorCode,
  ApiResponseEnvelope,
  ChatApiResponse,
  ChatRequestMessage,
  FlowerAssetItem,
  HealthCheckData,
  KatalogFlowerIncluded,
  KatalogProduct,
  StorePricingRules,
  StoreProfile,
  StoreSettings,
  StoreSettingsData,
  WorkshopSession,
  WrappingAssetItem,
};

export interface AppEnvConfig {
  appEnv: 'development' | 'production' | 'test';
  isDev: boolean;
  isProd: boolean;
  apiBaseUrl: string;
  apiTimeoutMs: number;
  enableMockFallback: boolean;
  appPublicUrl: string;
}

export interface ChatErrorState {
  code: ApiErrorCode;
  userMessage: string;
  retryable: boolean;
  failedPrompt: string;
}

export type AppRouteId =
  | 'home'
  | 'bloomcraft'
  | 'katalog'
  | 'chatbot'
  | 'workshop'
  | string;

export interface NavMenuItem {
  id: AppRouteId;
  label: string;
  icon: LucideIcon;
  isCenterFeatured?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  suggestedFollowUps?: string[];
  recommendedProductIds?: string[];
  suggestedAction?: {
    label: string;
    routeId: AppRouteId;
  };
}

export type CatalogCategory = 'bunga' | 'wrapping';

export type WrappingRole = 'wrapping-front' | 'wrapping-back';

export type WrappingSizeTier = 'Small' | 'Medium' | 'Large';

export type FlowerAsset = FlowerAssetItem;
export type WrappingAsset = WrappingAssetItem;

export interface FlowerLineItem {
  assetId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface WrappingEstimateItem {
  variantName: string;
  sizeTier: WrappingSizeTier;
  scaleRatio: number;
  price: number;
}

export interface PriceEstimateResult {
  flowers: FlowerLineItem[];
  totalStems: number;
  flowersSubtotal: number;
  wrapping: WrappingEstimateItem | null;
  wrappingSubtotal: number;
  arrangementFee: number;
  complexityLabel: 'Simple' | 'Balanced' | 'Grand Bouquet';
  totalEstimatedPrice: number;
  minPriceRange: number;
  maxPriceRange: number;
}

export interface CanvasAssetsProgress {
  loadedCount: number;
  totalCount: number;
}

export type ThemeMode = 'light' | 'dark';

export interface CanvasContextValue {
  // Theme State (Light / Dark Mode)
  theme: ThemeMode;
  toggleTheme: () => void;
  // Navigation & Route State
  activeRoute: AppRouteId;
  setActiveRoute: (route: AppRouteId) => void;
  isNavDrawerOpen: boolean;
  setIsNavDrawerOpen: (open: boolean) => void;
  // Dynamic Assets, Store Settings, Catalog, & Workshop State
  flowers: FlowerAssetItem[];
  wrappings: WrappingAssetItem[];
  catalogProducts: KatalogProduct[];
  isAssetsLoading: boolean;
  isCanvasAssetsReady: boolean;
  canvasAssetsProgress: CanvasAssetsProgress;
  assetsError: string | null;
  reloadAssets: () => void;
  isCatalogLoading: boolean;
  catalogError: string | null;
  reloadCatalog: () => void;
  workshops: WorkshopSession[];
  isWorkshopsLoading: boolean;
  workshopsError: string | null;
  reloadWorkshops: () => void;
  storeSettings: StoreSettingsData | null;
  // Shared Product Detail Modal State (used in KatalogView & ChatBotView Inline Cards)
  selectedKatalogProduct: KatalogProduct | null;
  setSelectedKatalogProduct: (product: KatalogProduct | null) => void;
  // ChatBot State
  chatMessages: ChatMessage[];
  isChatTyping: boolean;
  chatError: ChatErrorState | null;
  activeFollowUps: string[];
  sendChatMessage: (promptText: string) => void;
  retryLastChatMessage: () => void;
  resetChatMessages: () => void;
  // Canvas State
  canvas: Canvas | null;
  setCanvas: (canvas: Canvas | null) => void;
  artboardRef: FabricObject | null;
  setArtboardRef: (rect: FabricObject | null) => void;
  activeObject: FabricObject | null;
  activeObjectName: string | null;
  activeObjectCategory: CatalogCategory | null;
  activeCategory: CatalogCategory;
  setActiveCategory: (category: CatalogCategory) => void;
  isPriceModalOpen: boolean;
  setIsPriceModalOpen: (open: boolean) => void;
  artboardSize: { width: number; height: number };
  zoom: number;
  setZoomLevel: (newZoom: number) => void;
  syncZoomState: (newZoom: number) => void;
  fitToScreen: () => void;
  setFitToScreenFn: (fn: () => void) => void;
  itemCount: number;
  // History
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  saveHistory: () => void;
  // Catalog Actions (ONLY Bunga & Wrapping)
  addFlowerAsset: (asset: FlowerAssetItem) => Promise<void>;
  addOrReplaceWrapping: (wrapping: WrappingAssetItem) => Promise<void>;
  // Contextual Actions
  bringForward: () => void;
  sendBackward: () => void;
  flipHorizontal: () => void;
  duplicateSelectedObject: () => Promise<void>;
  deleteSelectedObject: () => void;
  clearCanvas: () => void;
  exportCanvas: (format: 'png' | 'jpg' | 'json') => Promise<void>;
}
