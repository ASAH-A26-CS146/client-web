import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { type Canvas, type FabricObject, Point } from 'fabric';
import { DEFAULT_ROUTE_ID } from '../data/navigationConfig';
import { ApiClientError } from '../services/apiClient';
import { assetService } from '../services/assetService';
import { storeService } from '../services/storeService';
import {
  createEmptyAiSlots,
  generateChatSessionId,
  INITIAL_CHAT_MESSAGES,
  INITIAL_SUGGESTED_FOLLOW_UPS,
  MAX_AI_MESSAGE_LENGTH,
  sendAiChatMessage,
  sendAiSelection,
} from '../services/chatService';
import type {
  AiCanvasBuilderInitialConfig,
  AiChatResponse,
  AiChatSlots,
  AiNextAction,
  AiSelectionField,
  AppRouteId,
  BuilderPreset,
  CanvasAssetsProgress,
  CanvasContextValue,
  CanvasLayerSummary,
  CatalogCategory,
  ChatErrorState,
  ChatMessage,
  ChatProductContext,
  FillerAssetItem,
  FlowerAssetItem,
  KatalogProduct,
  OtherAssetItem,
  StoreSettings,
  ThemeMode,
  WorkshopSession,
  WrappingAssetItem,
} from '../types/canvas.types';
import { useCanvasHistory } from '../hooks/useCanvasHistory';
import { preloadCanvasAssets } from '../utils/assetPreloader';
import { exportBrandedBouquetImage } from '../utils/canvasExporter';
import { formatRupiah } from '../utils/formatters';
import {
  applyObjectConstraints,
  buildLayerSummaries,
  computeNormalizedScale,
  enforceLayerOrder,
  getLayerRole,
  getObjectCategory,
  getObjectMeta,
  isOtherObject,
  isWrappingObject,
  loadFabricImageSafe,
  moveObjectInZone,
  resolveFrontLayerOpacity,
  syncWrappingPartner,
} from '../utils/canvasLayerManager';

const CanvasContext = createContext<CanvasContextValue | undefined>(undefined);

function createUid(prefix = 'item'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const THEME_STORAGE_KEY = 'bloomcraft-theme';
const BUILDER_CONFIG_STORAGE_KEY = 'bloomcraft-ai-builder-config';
const CHAT_PRODUCT_CONTEXT_STORAGE_KEY = 'bloomcraft-ai-chat-product-context';

function readInitialChatProductContext(): ChatProductContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CHAT_PRODUCT_CONTEXT_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as ChatProductContext;
    }
  } catch {
    // ignore storage parse issues
  }
  return null;
}

function readInitialChatProductIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('productId')?.trim() || null;
}

function readInitialBuilderConfig(): AiCanvasBuilderInitialConfig | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryBaseProductId = params.get('baseProductId')?.trim() || null;

  let stored: AiCanvasBuilderInitialConfig | null = null;
  try {
    const raw = window.sessionStorage.getItem(BUILDER_CONFIG_STORAGE_KEY);
    if (raw) {
      stored = JSON.parse(raw) as AiCanvasBuilderInitialConfig;
    }
  } catch {
    // ignore storage parse issues
  }

  if (queryBaseProductId) {
    return {
      ...(stored ?? {}),
      baseProductId: queryBaseProductId,
    };
  }

  return stored;
}

function resolveInitialRoute(): AppRouteId {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('baseProductId')?.trim()) {
      return 'bloomcraft';
    }
    if (params.get('productId')?.trim()) {
      return 'chatbot';
    }
  }
  return DEFAULT_ROUTE_ID;
}

function resolveInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export const CanvasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme State (Light / Dark Mode)
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage write issues
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Navigation & Route State
  const [activeRoute, setActiveRouteState] = useState<AppRouteId>(resolveInitialRoute);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState<boolean>(false);

  // Dynamic Assets & Catalog State (loaded via assetService.ts & cached in memory)
  const [flowers, setFlowers] = useState<FlowerAssetItem[]>([]);
  const [fillers, setFillers] = useState<FillerAssetItem[]>([]);
  const [wrappings, setWrappings] = useState<WrappingAssetItem[]>([]);
  const [others, setOthers] = useState<OtherAssetItem[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<KatalogProduct[]>([]);
  const [isAssetsLoading, setIsAssetsLoading] = useState<boolean>(true);
  const [isCanvasAssetsReady, setIsCanvasAssetsReady] = useState<boolean>(false);
  const [canvasAssetsProgress, setCanvasAssetsProgress] =
    useState<CanvasAssetsProgress>({ loadedCount: 0, totalCount: 0 });
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [workshops, setWorkshops] = useState<WorkshopSession[]>([]);
  const [isWorkshopsLoading, setIsWorkshopsLoading] = useState<boolean>(true);
  const [workshopsError, setWorkshopsError] = useState<string | null>(null);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);

  // Shared Product Detail Modal State (for KatalogView & ChatBotView)
  const [selectedKatalogProduct, setSelectedKatalogProduct] =
    useState<KatalogProduct | null>(null);

  // ChatBot State (powered by /api/v1/ai/chat & /api/v1/ai/selection)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    INITIAL_CHAT_MESSAGES
  );
  const [chatSlots, setChatSlots] = useState<AiChatSlots>(createEmptyAiSlots);
  const [chatNextAction, setChatNextAction] = useState<AiNextAction | null>(null);
  const [chatProductContext, setChatProductContextState] =
    useState<ChatProductContext | null>(readInitialChatProductContext);
  const [isChatTyping, setIsChatTyping] = useState<boolean>(false);

  const setChatProductContext = useCallback((ctx: ChatProductContext | null) => {
    setChatProductContextState(ctx);
    if (typeof window === 'undefined') return;
    try {
      if (ctx) {
        window.sessionStorage.setItem(
          CHAT_PRODUCT_CONTEXT_STORAGE_KEY,
          JSON.stringify(ctx)
        );
      } else {
        window.sessionStorage.removeItem(CHAT_PRODUCT_CONTEXT_STORAGE_KEY);
        const url = new URL(window.location.href);
        if (url.searchParams.has('productId')) {
          url.searchParams.delete('productId');
          window.history.replaceState({}, '', url.toString());
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [chatError, setChatError] = useState<ChatErrorState | null>(null);
  const [activeFollowUps, setActiveFollowUps] = useState<string[]>(
    INITIAL_SUGGESTED_FOLLOW_UPS
  );
  const [builderPreferenceContext, setBuilderPreferenceContextState] =
    useState<AiCanvasBuilderInitialConfig | null>(readInitialBuilderConfig);
  const [pendingHydrateConfig, setPendingHydrateConfig] =
    useState<AiCanvasBuilderInitialConfig | null>(readInitialBuilderConfig);

  const setBuilderPreferenceContext = useCallback(
    (config: AiCanvasBuilderInitialConfig | null) => {
      setBuilderPreferenceContextState(config);
      if (typeof window === 'undefined') return;
      try {
        if (config) {
          window.sessionStorage.setItem(
            BUILDER_CONFIG_STORAGE_KEY,
            JSON.stringify(config)
          );
        } else {
          window.sessionStorage.removeItem(BUILDER_CONFIG_STORAGE_KEY);
          const url = new URL(window.location.href);
          if (url.searchParams.has('baseProductId')) {
            url.searchParams.delete('baseProductId');
            window.history.replaceState({}, '', url.toString());
          }
        }
      } catch {
        // ignore storage errors
      }
    },
    []
  );

  const chatSessionIdRef = useRef<string>(generateChatSessionId());
  const chatSlotsRef = useRef<AiChatSlots>(chatSlots);
  chatSlotsRef.current = chatSlots;
  const chatTurnCountRef = useRef<number>(0);

  // Canvas State
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [artboardRef, setArtboardRef] = useState<FabricObject | null>(null);
  const [activeObject, setActiveObject] = useState<FabricObject | null>(null);
  const [activeObjectName, setActiveObjectName] = useState<string | null>(null);
  const [activeObjectCategory, setActiveObjectCategory] =
    useState<CatalogCategory | null>(null);
  const [activeCategory, setActiveCategory] = useState<CatalogCategory>('bunga');
  const [isPriceModalOpen, setIsPriceModalOpen] = useState<boolean>(false);
  const [itemCount, setItemCount] = useState<number>(0);
  const [isLayerPanelOpen, setIsLayerPanelOpen] = useState<boolean>(false);
  const [layerItems, setLayerItems] = useState<CanvasLayerSummary[]>([]);

  const toggleLayerPanel = useCallback(() => {
    setIsLayerPanelOpen((prev) => !prev);
  }, []);

  // Calibrated 1:1 square artboard dimensions (540x540)
  const [artboardSize] = useState<{ width: number; height: number }>({
    width: 540,
    height: 540,
  });
  const [zoom, setZoom] = useState<number>(100);

  const fitToScreenRef = useRef<() => void>(() => {});
  const isBatchUpdatingRef = useRef<boolean>(false);
  const chatMessagesRef = useRef<ChatMessage[]>(chatMessages);
  chatMessagesRef.current = chatMessages;

  const setActiveRoute = useCallback((route: AppRouteId) => {
    setActiveRouteState(route);
    if (route === 'bloomcraft') {
      requestAnimationFrame(() => {
        fitToScreenRef.current();
      });
    }
  }, []);

  const reloadAssets = useCallback(() => {
    setIsAssetsLoading(true);
    setIsCanvasAssetsReady(false);
    setCanvasAssetsProgress({ loadedCount: 0, totalCount: 0 });
    setAssetsError(null);

    void (async () => {
      try {
        const loadOptionalAsset = async <T,>(
          fetcher: () => Promise<T[]>,
          label: string
        ): Promise<T[]> => {
          try {
            return await fetcher();
          } catch (err) {
            if (err instanceof ApiClientError && err.statusCode === 404) {
              console.warn(`[CanvasContext] Endpoint ${label} belum tersedia (404), menggunakan daftar kosong.`);
              return [];
            }
            throw err;
          }
        };

        const [loadedFlowers, loadedFillers, loadedWrappings, loadedOthers] =
          await Promise.all([
            assetService.getFlowers(),
            loadOptionalAsset(() => assetService.getFillers(), 'fillers'),
            assetService.getWrappings(),
            loadOptionalAsset(() => assetService.getOthers(), 'others'),
          ]);
        setFlowers(loadedFlowers);
        setFillers(loadedFillers);
        setWrappings(loadedWrappings);
        setOthers(loadedOthers);

        // Full Asset Preloading Gate: tunggu seluruh gambar bunga, filler, wrapping, & others selesai dimuat ke memori
        await preloadCanvasAssets(
          loadedFlowers,
          loadedFillers,
          loadedWrappings,
          loadedOthers,
          (progress) => {
            setCanvasAssetsProgress(progress);
          }
        );

        setIsCanvasAssetsReady(true);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.userMessage
            : 'Gagal memuat aset bunga dan wrapping. Silakan coba lagi.';
        setAssetsError(msg);
        setIsCanvasAssetsReady(false);
      } finally {
        setIsAssetsLoading(false);
      }
    })();
  }, []);

  const reloadCatalog = useCallback(() => {
    setIsCatalogLoading(true);
    setCatalogError(null);

    void (async () => {
      try {
        const loadedCatalog = await assetService.getCatalogProducts();
        setCatalogProducts(loadedCatalog);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.userMessage
            : 'Gagal memuat katalog produk. Silakan coba lagi.';
        setCatalogError(msg);
      } finally {
        setIsCatalogLoading(false);
      }
    })();
  }, []);

  const reloadWorkshops = useCallback(() => {
    setIsWorkshopsLoading(true);
    setWorkshopsError(null);

    void (async () => {
      try {
        const loadedWorkshops = await assetService.getWorkshops();
        setWorkshops(loadedWorkshops);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.userMessage
            : 'Gagal memuat jadwal workshop. Silakan coba lagi.';
        setWorkshopsError(msg);
      } finally {
        setIsWorkshopsLoading(false);
      }
    })();
  }, []);

  const reloadStoreSettings = useCallback(() => {
    void (async () => {
      try {
        const loadedSettings = await storeService.getStoreSettings();
        setStoreSettings(loadedSettings);

        const aiCfg = loadedSettings.aiAssistantConfig;
        const customWelcome = aiCfg?.welcomeMessage?.trim();
        const customFollowUps =
          Array.isArray(aiCfg?.defaultSuggestedFollowUps) &&
          aiCfg.defaultSuggestedFollowUps.length > 0
            ? aiCfg.defaultSuggestedFollowUps
            : null;

        // Perbarui sapaan awal & follow-up chips secara dinamis jika pengguna belum mulai mengirim pesan
        if (
          (customWelcome || customFollowUps) &&
          chatMessagesRef.current.length === 1 &&
          chatMessagesRef.current[0].id === 'welcome-ai'
        ) {
          setChatMessages([
            {
              ...chatMessagesRef.current[0],
              text: customWelcome || chatMessagesRef.current[0].text,
              suggestedFollowUps:
                customFollowUps ?? chatMessagesRef.current[0].suggestedFollowUps,
            },
          ]);
          if (customFollowUps) {
            setActiveFollowUps(customFollowUps);
          }
        }
      } catch (err) {
        // Store settings bersifat non-blocking; fallback otomatis ke pricingConfig.ts & env.whatsappNumber
        console.warn('[CanvasContext] Gagal memuat pengaturan toko dari GET /settings:', err);
      }
    })();
  }, []);

  // Initial load of dynamic assets, catalog products, workshops, & store settings once on mount (cached across routes/tabs)
  useEffect(() => {
    reloadAssets();
    reloadCatalog();
    reloadWorkshops();
    reloadStoreSettings();
  }, [reloadAssets, reloadCatalog, reloadWorkshops, reloadStoreSettings]);

  const applyAiResponse = useCallback((apiRes: AiChatResponse) => {
    setChatSlots(apiRes.slots);
    chatSlotsRef.current = apiRes.slots;
    setChatNextAction(apiRes.nextAction ?? null);

    const aiMsg: ChatMessage = {
      id: createUid('msg-ai'),
      sender: 'ai',
      text: apiRes.replyText,
      timestamp: getTimeLabel(),
      suggestedFollowUps: apiRes.suggestedFollowUps,
      recommendedProductIds: apiRes.recommendedProductIds,
      recommendedProducts: apiRes.recommendedProducts,
      cta: apiRes.cta,
      nextAction: apiRes.nextAction ?? null,
    };

    setChatMessages((prev) => [...prev, aiMsg]);
    setActiveFollowUps(apiRes.suggestedFollowUps ?? []);
  }, []);

  const buildChatErrorState = useCallback(
    (
      err: unknown,
      failedPrompt: string,
      failedSelection?: ChatErrorState['failedSelection']
    ): ChatErrorState => {
      if (err instanceof ApiClientError) {
        const dataRecord =
          err.responseData && typeof err.responseData === 'object'
            ? (err.responseData as Record<string, unknown>)
            : null;
        const ctaRecord =
          dataRecord?.cta && typeof dataRecord.cta === 'object'
            ? (dataRecord.cta as Record<string, unknown>)
            : null;
        const waRecord =
          ctaRecord?.whatsapp && typeof ctaRecord.whatsapp === 'object'
            ? (ctaRecord.whatsapp as Record<string, unknown>)
            : null;

        const fallbackWhatsappUrl =
          typeof waRecord?.prefilledUrl === 'string' &&
          waRecord.prefilledUrl.trim()
            ? waRecord.prefilledUrl.trim()
            : undefined;
        const fallbackWhatsappLabel =
          typeof waRecord?.label === 'string' && waRecord.label.trim()
            ? waRecord.label.trim()
            : undefined;

        return {
          code: err.code,
          userMessage: err.userMessage,
          retryable: err.retryable,
          failedPrompt,
          statusCode: err.statusCode,
          retryAfterSeconds: err.retryAfterSeconds,
          fallbackWhatsappUrl,
          fallbackWhatsappLabel,
          failedSelection,
        };
      }

      return {
        code: 'NETWORK_OFFLINE',
        userMessage:
          'Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi.',
        retryable: true,
        failedPrompt,
        failedSelection,
      };
    },
    []
  );

  const executeChatRequest = useCallback(
    async (promptText: string) => {
      setIsChatTyping(true);
      setChatError(null);

      try {
        const apiRes = await sendAiChatMessage({
          message: promptText,
          slots: chatSlotsRef.current,
          sessionId: chatSessionIdRef.current,
          turnCount: chatTurnCountRef.current,
        });
        chatTurnCountRef.current += 1;
        applyAiResponse(apiRes);
      } catch (err) {
        setChatError(buildChatErrorState(err, promptText));
      } finally {
        setIsChatTyping(false);
      }
    },
    [applyAiResponse, buildChatErrorState]
  );

  const executeSelectionRequest = useCallback(
    async (
      field: AiSelectionField,
      value: string | number,
      displayLabel: string
    ) => {
      setIsChatTyping(true);
      setChatError(null);

      try {
        const apiRes = await sendAiSelection({
          field,
          value,
          slots: chatSlotsRef.current,
          sessionId: chatSessionIdRef.current,
        });
        applyAiResponse(apiRes);
      } catch (err) {
        setChatError(
          buildChatErrorState(err, displayLabel, {
            field,
            value,
            displayLabel,
          })
        );
      } finally {
        setIsChatTyping(false);
      }
    },
    [applyAiResponse, buildChatErrorState]
  );

  const sendChatMessage = useCallback(
    (promptText: string) => {
      const trimmed = promptText.trim().slice(0, MAX_AI_MESSAGE_LENGTH);
      if (!trimmed || isChatTyping) return;

      const userMsg: ChatMessage = {
        id: createUid('msg-user'),
        sender: 'user',
        text: trimmed,
        timestamp: getTimeLabel(),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      void executeChatRequest(trimmed);
    },
    [executeChatRequest, isChatTyping]
  );

  const sendChatSelection = useCallback(
    (field: AiSelectionField, value: string | number, displayLabel?: string) => {
      if (isChatTyping) return;
      const label = displayLabel?.trim() || String(value);

      const userMsg: ChatMessage = {
        id: createUid('msg-user'),
        sender: 'user',
        text: label,
        timestamp: getTimeLabel(),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      void executeSelectionRequest(field, value, label);
    },
    [executeSelectionRequest, isChatTyping]
  );

  const retryLastChatMessage = useCallback(() => {
    if (!chatError || isChatTyping) return;
    if (chatError.failedSelection) {
      const { field, value, displayLabel } = chatError.failedSelection;
      void executeSelectionRequest(field, value, displayLabel);
      return;
    }
    void executeChatRequest(chatError.failedPrompt);
  }, [chatError, isChatTyping, executeChatRequest, executeSelectionRequest]);

  const resetChatMessages = useCallback(() => {
    const customWelcome = storeSettings?.aiAssistantConfig?.welcomeMessage?.trim();
    const customFollowUps =
      storeSettings?.aiAssistantConfig?.defaultSuggestedFollowUps &&
      storeSettings.aiAssistantConfig.defaultSuggestedFollowUps.length > 0
        ? storeSettings.aiAssistantConfig.defaultSuggestedFollowUps
        : INITIAL_SUGGESTED_FOLLOW_UPS;

    const emptySlots = createEmptyAiSlots();
    chatSessionIdRef.current = generateChatSessionId();
    chatSlotsRef.current = emptySlots;
    chatTurnCountRef.current = 0;

    setChatSlots(emptySlots);
    setChatNextAction(null);
    setChatProductContext(null);
    setChatMessages([
      {
        ...INITIAL_CHAT_MESSAGES[0],
        text: customWelcome || INITIAL_CHAT_MESSAGES[0].text,
        suggestedFollowUps: customFollowUps,
      },
    ]);
    setActiveFollowUps(customFollowUps);
    setChatError(null);
    setIsChatTyping(false);
  }, [storeSettings]);

  // Hydrate chatProductContext dari URL ?productId= jika halaman di-refresh
  useEffect(() => {
    const urlProductId = readInitialChatProductIdFromUrl();
    if (!urlProductId || catalogProducts.length === 0) return;
    if (chatProductContext?.id === urlProductId) return;

    const matched = catalogProducts.find((p) => p.id === urlProductId);
    if (matched) {
      setChatProductContext({
        id: matched.id,
        name: matched.name,
        category: matched.category,
        price: matched.price,
        discountPrice: matched.discountPrice,
        occasion: matched.occasion,
        wrappingColor: matched.wrappingColor,
        imageUrl: matched.imageUrl,
      });
    }
  }, [catalogProducts, chatProductContext, setChatProductContext]);

  const openCanvasBuilderFromAi = useCallback(
    (config?: AiCanvasBuilderInitialConfig | null) => {
      const normalizedConfig = config ?? null;
      setBuilderPreferenceContext(normalizedConfig);
      if (normalizedConfig && typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          if (normalizedConfig.baseProductId) {
            url.searchParams.set('baseProductId', normalizedConfig.baseProductId);
          } else {
            url.searchParams.delete('baseProductId');
          }
          window.history.replaceState({}, '', url.toString());
        } catch {
          // ignore history errors
        }
      }
      if (normalizedConfig?.builderPreset || normalizedConfig?.baseProductId) {
        setPendingHydrateConfig(normalizedConfig);
      }
      setActiveRoute('bloomcraft');
    },
    [setActiveRoute, setBuilderPreferenceContext]
  );

  const syncItemCount = useCallback(() => {
    if (!canvas) {
      setItemCount(0);
      setLayerItems([]);
      return;
    }
    const objects = canvas.getObjects().filter((obj) => !getObjectMeta(obj).isArtboard);
    const backWrappings = objects.filter(
      (obj) => getObjectMeta(obj).wrappingRole === 'wrapping-back'
    ).length;
    setItemCount(Math.max(0, objects.length - backWrappings));
    setLayerItems(buildLayerSummaries(canvas, canvas.getActiveObject() || null));
  }, [canvas]);

  const handleAfterHistoryRestore = useCallback(
    (restoredArtboard: FabricObject | null) => {
      if (restoredArtboard) {
        setArtboardRef(restoredArtboard);
      }
      setActiveObject(null);
      setActiveObjectName(null);
      setActiveObjectCategory(null);
      syncItemCount();
    },
    [syncItemCount]
  );

  const { canUndo, canRedo, undo, redo, saveHistory, isHistoryProcessingRef } =
    useCanvasHistory({
      canvas,
      isEnabled: activeRoute === 'bloomcraft' && !isPriceModalOpen && !selectedKatalogProduct,
      onAfterRestore: handleAfterHistoryRestore,
    });

  // Listen to Fabric.js selection, real-time wrapping sync, and Z-index sandwich enforcement
  useEffect(() => {
    if (!canvas) return;

    const syncSelection = () => {
      const active = canvas.getActiveObject() || null;
      if (!active || getObjectMeta(active).isArtboard) {
        if (active && getObjectMeta(active).isArtboard) {
          canvas.discardActiveObject();
        }
        setActiveObject(null);
        setActiveObjectName(null);
        setActiveObjectCategory(null);
        setLayerItems(buildLayerSummaries(canvas, null));
        return;
      }

      if (active.type?.toLowerCase() === 'activeselection') {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        setActiveObject(null);
        setActiveObjectName(null);
        setActiveObjectCategory(null);
        setLayerItems(buildLayerSummaries(canvas, null));
        return;
      }

      const meta = getObjectMeta(active);
      const cat: CatalogCategory = getObjectCategory(active);

      setActiveObject(active);
      setActiveObjectName(meta.assetName || meta.name || 'Elemen Buket');
      setActiveObjectCategory(cat);
      setLayerItems(buildLayerSummaries(canvas, active));
    };

    const handleRealtimeTransform = (e: { target?: FabricObject }) => {
      const target = e.target;
      if (!target) return;

      if (isWrappingObject(target)) {
        // Real-time 100% identical sync between Depan.png and Belakang.png on every frame
        syncWrappingPartner(canvas, target);
      } else if (!isOtherObject(target)) {
        // Strict No-Scale guard for Bunga & Fillers
        const meta = getObjectMeta(target);
        if (typeof meta.lockedScale === 'number') {
          target.set({
            scaleX: meta.lockedScale,
            scaleY: meta.lockedScale,
          });
        }
      }
    };

    const handleObjectAdded = (e: { target?: FabricObject }) => {
      if (e.target && !getObjectMeta(e.target).isArtboard) {
        applyObjectConstraints(e.target);
      }
      if (!isHistoryProcessingRef.current && !isBatchUpdatingRef.current) {
        enforceLayerOrder(canvas);
        syncItemCount();
        saveHistory();
      }
    };

    const handleObjectModified = (e: { target?: FabricObject }) => {
      if (e.target && !getObjectMeta(e.target).isArtboard) {
        applyObjectConstraints(e.target);
        if (isWrappingObject(e.target)) {
          syncWrappingPartner(canvas, e.target);
        }
      }
      syncSelection();
      if (!isHistoryProcessingRef.current && !isBatchUpdatingRef.current) {
        saveHistory();
      }
    };

    const handleObjectRemoved = () => {
      syncSelection();
      syncItemCount();
      if (!isHistoryProcessingRef.current && !isBatchUpdatingRef.current) {
        saveHistory();
      }
    };

    canvas.on('selection:created', syncSelection);
    canvas.on('selection:updated', syncSelection);
    canvas.on('selection:cleared', syncSelection);
    canvas.on('object:moving', handleRealtimeTransform);
    canvas.on('object:scaling', handleRealtimeTransform);
    canvas.on('object:rotating', handleRealtimeTransform);
    canvas.on('object:added', handleObjectAdded);
    canvas.on('object:modified', handleObjectModified);
    canvas.on('object:removed', handleObjectRemoved);

    return () => {
      canvas.off('selection:created', syncSelection);
      canvas.off('selection:updated', syncSelection);
      canvas.off('selection:cleared', syncSelection);
      canvas.off('object:moving', handleRealtimeTransform);
      canvas.off('object:scaling', handleRealtimeTransform);
      canvas.off('object:rotating', handleRealtimeTransform);
      canvas.off('object:added', handleObjectAdded);
      canvas.off('object:modified', handleObjectModified);
      canvas.off('object:removed', handleObjectRemoved);
    };
  }, [canvas, saveHistory, syncItemCount, isHistoryProcessingRef]);

  // Add a Flower (Bunga) - strictly NO-SCALE and sandwiched between Wrapping
  const addFlowerAsset = useCallback(
    async (asset: FlowerAssetItem) => {
      if (!canvas) return;

      const targetDim =
        typeof asset.defaultHeightPx === 'number' && asset.defaultHeightPx > 40
          ? asset.defaultHeightPx
          : 165;

      const img = await loadFabricImageSafe(asset.imageUrl);
      const randomOffsetX = Math.round((Math.random() - 0.5) * 30); // ±15px
      const randomOffsetY = Math.round((Math.random() - 0.5) * 30); // ±15px
      const randomAngle = Math.round((Math.random() - 0.5) * 14);

      img.set({
        left: artboardSize.width / 2 + randomOffsetX,
        top: artboardSize.height / 2 - 20 + randomOffsetY,
        originX: 'center',
        originY: 'center',
        angle: randomAngle,
      });

      const uid = createUid(asset.id);
      Object.assign(img, {
        id: uid,
        layerId: uid,
        name: asset.name,
        assetName: asset.name,
        fileName: asset.fileName,
        assetId: asset.id,
        unitPrice: asset.unitPrice,
        assetCategory: 'bunga',
        category: 'bunga',
        layerRole: 'flower',
        isLocked: false,
        targetMaxDimension: targetDim,
      });

      isBatchUpdatingRef.current = true;
      try {
        applyObjectConstraints(img, targetDim);
        canvas.add(img);
        enforceLayerOrder(canvas);
        canvas.setActiveObject(img);
        canvas.requestRenderAll();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [canvas, artboardSize, syncItemCount, saveHistory]
  );

  // Add a Filler (Fillers) - strictly NO-SCALE and sandwiched between Wrapping alongside Bunga
  const addFillerAsset = useCallback(
    async (asset: FillerAssetItem) => {
      if (!canvas) return;

      const targetDim =
        typeof asset.defaultHeightPx === 'number' && asset.defaultHeightPx > 40
          ? asset.defaultHeightPx
          : 140;

      const img = await loadFabricImageSafe(asset.imageUrl);
      const randomOffsetX = Math.round((Math.random() - 0.5) * 30);
      const randomOffsetY = Math.round((Math.random() - 0.5) * 30);
      const randomAngle = Math.round((Math.random() - 0.5) * 14);

      img.set({
        left: artboardSize.width / 2 + randomOffsetX,
        top: artboardSize.height / 2 - 15 + randomOffsetY,
        originX: 'center',
        originY: 'center',
        angle: randomAngle,
      });

      const uid = createUid(`filler-${asset.id}`);
      Object.assign(img, {
        id: uid,
        layerId: uid,
        name: asset.name,
        assetName: asset.name,
        fileName: asset.fileName,
        assetId: asset.id,
        unitPrice: asset.unitPrice,
        assetCategory: 'fillers',
        category: 'fillers',
        layerRole: 'filler',
        isLocked: false,
        targetMaxDimension: targetDim,
      });

      isBatchUpdatingRef.current = true;
      try {
        applyObjectConstraints(img, targetDim);
        canvas.add(img);
        enforceLayerOrder(canvas);
        canvas.setActiveObject(img);
        canvas.requestRenderAll();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [canvas, artboardSize, syncItemCount, saveHistory]
  );

  // Add an Other asset (Pita & Aksesoris) - ALWAYS Top-Locked above wrapping-front
  const addOtherAsset = useCallback(
    async (asset: OtherAssetItem) => {
      if (!canvas) return;

      const targetDim =
        typeof asset.defaultHeightPx === 'number' && asset.defaultHeightPx > 40
          ? asset.defaultHeightPx
          : 120;

      const img = await loadFabricImageSafe(asset.imageUrl);
      const randomOffsetX = Math.round((Math.random() - 0.5) * 20);
      const randomOffsetY = Math.round((Math.random() - 0.5) * 20);

      img.set({
        left: artboardSize.width / 2 + randomOffsetX,
        top: artboardSize.height / 2 + 55 + randomOffsetY,
        originX: 'center',
        originY: 'center',
        angle: 0,
      });

      const uid = createUid(`other-${asset.id}`);
      Object.assign(img, {
        id: uid,
        layerId: uid,
        name: asset.name,
        assetName: asset.name,
        fileName: asset.fileName,
        assetId: asset.id,
        unitPrice: asset.unitPrice,
        assetCategory: 'others',
        category: 'others',
        layerRole: 'other',
        isLocked: false,
        targetMaxDimension: targetDim,
      });

      isBatchUpdatingRef.current = true;
      try {
        applyObjectConstraints(img, targetDim);
        canvas.add(img);
        enforceLayerOrder(canvas);
        canvas.setActiveObject(img);
        canvas.requestRenderAll();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [canvas, artboardSize, syncItemCount, saveHistory]
  );

  const openCanvasBuilderFromProduct = useCallback(
    (product: KatalogProduct) => {
      setSelectedKatalogProduct(null);
      openCanvasBuilderFromAi({
        baseProductId: product.id,
        productName: product.name,
        builderPreset: product.builderPreset ?? null,
        occasion: product.occasion?.[0] ?? null,
        colorPalette: product.wrappingColor || null,
        maxBudget: product.discountPrice ?? product.price,
      });
    },
    [openCanvasBuilderFromAi]
  );

  const openChatBotFromProduct = useCallback(
    (product: KatalogProduct) => {
      setSelectedKatalogProduct(null);
      const effectivePrice = product.discountPrice ?? product.price;
      const productCtx: ChatProductContext = {
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        discountPrice: product.discountPrice,
        occasion: product.occasion,
        wrappingColor: product.wrappingColor,
        imageUrl: product.imageUrl,
      };
      setChatProductContext(productCtx);

      if (typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('productId', product.id);
          window.history.replaceState({}, '', url.toString());
        } catch {
          // ignore history errors
        }
      }

      // Isi slots awal yang relevan dari produk agar respons AI langsung kontekstual
      const nextSlots: AiChatSlots = {
        acara: product.occasion?.[0] ?? chatSlotsRef.current.acara,
        anggaran: effectivePrice > 0 ? effectivePrice : chatSlotsRef.current.anggaran,
        warna: chatSlotsRef.current.warna,
      };
      setChatSlots(nextSlots);
      chatSlotsRef.current = nextSlots;

      setActiveRoute('chatbot');

      const prompt = `Halo BloomCraft AI, saya tertarik dengan buket ${product.name} (${formatRupiah(effectivePrice)}). Bisa bantu info detail atau rekomendasikan variasi serupa?`.slice(
        0,
        MAX_AI_MESSAGE_LENGTH
      );

      if (!isChatTyping) {
        const userMsg: ChatMessage = {
          id: createUid('msg-user'),
          sender: 'user',
          text: prompt,
          timestamp: getTimeLabel(),
        };
        setChatMessages((prev) => [...prev, userMsg]);
        void executeChatRequest(prompt);
      }
    },
    [setChatProductContext, setActiveRoute, isChatTyping, executeChatRequest]
  );

  // Hydrate entire 2D Bouquet Builder canvas from a BuilderPreset (from AI CTA or Catalog Product)
  const hydrateCanvasFromPreset = useCallback(
    async (preset: BuilderPreset) => {
      if (!canvas) return;

      isBatchUpdatingRef.current = true;
      try {
        // 1. Bersihkan seluruh objek non-artboard pada kanvas
        const existingObjects = canvas
          .getObjects()
          .filter((obj) => !getObjectMeta(obj).isArtboard);
        existingObjects.forEach((obj) => canvas.remove(obj));

        // 2. Pasang wrapping sesuai preset.wrappingId (jika ditemukan)
        if (preset.wrappingId) {
          const matchedWrap = wrappings.find((w) => w.id === preset.wrappingId);
          if (matchedWrap) {
            try {
              const [backImg, frontImg] = await Promise.all([
                loadFabricImageSafe(matchedWrap.backImageUrl),
                loadFabricImageSafe(matchedWrap.frontImageUrl),
              ]);
              const defaultWrapDim =
                typeof matchedWrap.defaultHeightPx === 'number' &&
                matchedWrap.defaultHeightPx > 80
                  ? matchedWrap.defaultHeightPx
                  : 360;
              const sharedScale = computeNormalizedScale(frontImg, defaultWrapDim);
              const groupId = createUid(`preset-wrap-${matchedWrap.id}`);
              const resolvedFrontOpacity = resolveFrontLayerOpacity(
                matchedWrap.frontLayerOpacity
              );

              const commonTransform = {
                left: artboardSize.width / 2,
                top: artboardSize.height / 2 + 25,
                originX: 'center' as const,
                originY: 'center' as const,
                scaleX: sharedScale,
                scaleY: sharedScale,
                angle: 0,
              };

              backImg.set({ ...commonTransform, opacity: 1 });
              Object.assign(backImg, {
                id: `${groupId}-back`,
                layerId: groupId,
                name: `Wrapping ${matchedWrap.name}`,
                assetName: matchedWrap.name,
                assetId: matchedWrap.id,
                wrappingId: matchedWrap.id,
                wrappingName: matchedWrap.name,
                frontLayerOpacity: resolvedFrontOpacity,
                basePrice: matchedWrap.basePrice,
                assetCategory: 'wrapping',
                category: 'wrapping',
                layerRole: 'wrapping-back',
                wrappingRole: 'wrapping-back',
                wrappingGroupId: groupId,
                isLocked: false,
                targetMaxDimension: defaultWrapDim,
              });

              frontImg.set({
                ...commonTransform,
                opacity: resolvedFrontOpacity,
              });
              Object.assign(frontImg, {
                id: `${groupId}-front`,
                layerId: groupId,
                name: `Wrapping ${matchedWrap.name}`,
                assetName: matchedWrap.name,
                assetId: matchedWrap.id,
                wrappingId: matchedWrap.id,
                wrappingName: matchedWrap.name,
                frontLayerOpacity: resolvedFrontOpacity,
                basePrice: matchedWrap.basePrice,
                assetCategory: 'wrapping',
                category: 'wrapping',
                layerRole: 'wrapping-front',
                wrappingRole: 'wrapping-front',
                wrappingGroupId: groupId,
                isLocked: false,
                targetMaxDimension: defaultWrapDim,
              });

              applyObjectConstraints(backImg);
              applyObjectConstraints(frontImg);
              canvas.add(backImg, frontImg);
              syncWrappingPartner(canvas, frontImg);
            } catch (wrapErr) {
              console.warn(
                `[CanvasContext] Gagal memuat wrapping preset "${preset.wrappingId}":`,
                wrapErr
              );
            }
          }
        }

        // 3. Urutkan items berdasarkan zIndex (ascending) lalu muat masing-masing aset dengan aman
        const sortedItems = [...preset.items]
          .map((item, idx) => ({ item, idx }))
          .sort((a, b) => {
            const za = typeof a.item.zIndex === 'number' ? a.item.zIndex : a.idx;
            const zb = typeof b.item.zIndex === 'number' ? b.item.zIndex : b.idx;
            return za - zb;
          })
          .map((entry) => entry.item);

        for (const item of sortedItems) {
          const matchedAsset =
            item.type === 'flower'
              ? flowers.find((f) => f.id === item.assetId)
              : item.type === 'filler'
                ? fillers.find((f) => f.id === item.assetId)
                : others.find((o) => o.id === item.assetId);

          if (!matchedAsset) {
            // Lewati dengan aman jika aset sudah dihapus/dinonaktifkan admin
            continue;
          }

          try {
            const img = await loadFabricImageSafe(matchedAsset.imageUrl);
            const fallbackDim =
              item.type === 'flower'
                ? 150
                : item.type === 'filler'
                  ? 140
                  : 120;
            const targetDim =
              typeof matchedAsset.defaultHeightPx === 'number' &&
              matchedAsset.defaultHeightPx > 40
                ? matchedAsset.defaultHeightPx
                : fallbackDim;

            const scaleMultiplier =
              typeof item.scale === 'number' &&
              Number.isFinite(item.scale) &&
              item.scale > 0
                ? item.scale
                : 1;
            const computedScale = Number(
              (computeNormalizedScale(img, targetDim) * scaleMultiplier).toFixed(4)
            );

            img.set({
              left: item.x,
              top: item.y,
              originX: 'center',
              originY: 'center',
              angle: typeof item.rotation === 'number' ? item.rotation : 0,
              scaleX: computedScale,
              scaleY: computedScale,
            });

            const uid = createUid(`preset-${item.type}-${matchedAsset.id}`);
            const assetCategory: CatalogCategory =
              item.type === 'flower'
                ? 'bunga'
                : item.type === 'filler'
                  ? 'fillers'
                  : 'others';

            Object.assign(img, {
              id: uid,
              layerId: uid,
              name: matchedAsset.name,
              assetName: matchedAsset.name,
              fileName: matchedAsset.fileName,
              assetId: matchedAsset.id,
              unitPrice: matchedAsset.unitPrice,
              assetCategory,
              category: assetCategory,
              layerRole: item.type,
              isLocked: false,
              targetMaxDimension: targetDim,
              lockedScale: item.type === 'other' ? undefined : computedScale,
            });

            applyObjectConstraints(img);
            canvas.add(img);
          } catch (itemErr) {
            console.warn(
              `[CanvasContext] Gagal memuat item preset "${item.assetId}":`,
              itemErr
            );
          }
        }

        enforceLayerOrder(canvas);
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        fitToScreenRef.current();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [
      canvas,
      wrappings,
      flowers,
      fillers,
      others,
      artboardSize,
      syncItemCount,
      saveHistory,
    ]
  );

  // Otomatis hydrate kanvas ketika pendingHydrateConfig ada dan aset kanvas sudah siap
  useEffect(() => {
    if (!pendingHydrateConfig || !canvas || !isCanvasAssetsReady) return;

    const directPreset = pendingHydrateConfig.builderPreset ?? null;
    if (directPreset) {
      setPendingHydrateConfig(null);
      void hydrateCanvasFromPreset(directPreset);
      return;
    }

    if (pendingHydrateConfig.baseProductId) {
      if (isCatalogLoading) return;
      const matchedProduct = catalogProducts.find(
        (p) => p.id === pendingHydrateConfig.baseProductId
      );
      setPendingHydrateConfig(null);
      if (matchedProduct?.builderPreset) {
        void hydrateCanvasFromPreset(matchedProduct.builderPreset);
      }
      return;
    }

    setPendingHydrateConfig(null);
  }, [
    pendingHydrateConfig,
    canvas,
    isCanvasAssetsReady,
    isCatalogLoading,
    catalogProducts,
    hydrateCanvasFromPreset,
  ]);

  // Add or Replace Linked Wrapping Pair (Belakang.png at bottom, Depan.png at top, 100% synced)
  const addOrReplaceWrapping = useCallback(
    async (wrapping: WrappingAssetItem) => {
      if (!canvas) return;

      isBatchUpdatingRef.current = true;
      try {
        const existingWrappings = canvas
          .getObjects()
          .filter((obj) => isWrappingObject(obj));

        const defaultWrapDim =
          typeof wrapping.defaultHeightPx === 'number' &&
          wrapping.defaultHeightPx > 80
            ? wrapping.defaultHeightPx
            : 360;

        let preservedLeft = artboardSize.width / 2;
        let preservedTop = artboardSize.height / 2 + 25;
        let preservedAngle = 0;
        let preservedFlipX = false;
        let preservedTargetDim = defaultWrapDim;

        if (existingWrappings.length > 0) {
          const refObj = existingWrappings[0];
          preservedLeft = refObj.left ?? preservedLeft;
          preservedTop = refObj.top ?? preservedTop;
          preservedAngle = refObj.angle ?? 0;
          preservedFlipX = Boolean(refObj.flipX);
          const currentRenderedMax = Math.max(
            refObj.getScaledWidth(),
            refObj.getScaledHeight()
          );
          if (currentRenderedMax > 80) {
            preservedTargetDim = currentRenderedMax;
          }

          existingWrappings.forEach((oldObj) => canvas.remove(oldObj));
        }

        const [backImg, frontImg] = await Promise.all([
          loadFabricImageSafe(wrapping.backImageUrl),
          loadFabricImageSafe(wrapping.frontImageUrl),
        ]);

        const sharedScale = computeNormalizedScale(frontImg, preservedTargetDim);
        const groupId = createUid(`wrap-group-${wrapping.id}`);
        const resolvedFrontOpacity = resolveFrontLayerOpacity(
          wrapping.frontLayerOpacity
        );

        const commonTransform = {
          left: preservedLeft,
          top: preservedTop,
          originX: 'center' as const,
          originY: 'center' as const,
          scaleX: sharedScale,
          scaleY: sharedScale,
          angle: preservedAngle,
          flipX: preservedFlipX,
        };

        backImg.set({
          ...commonTransform,
          opacity: 1,
        });
        Object.assign(backImg, {
          id: `${groupId}-back`,
          layerId: groupId,
          name: `Wrapping ${wrapping.name}`,
          assetName: wrapping.name,
          assetId: wrapping.id,
          wrappingId: wrapping.id,
          wrappingName: wrapping.name,
          frontLayerOpacity: resolvedFrontOpacity,
          basePrice: wrapping.basePrice,
          assetCategory: 'wrapping',
          category: 'wrapping',
          layerRole: 'wrapping-back',
          wrappingRole: 'wrapping-back',
          wrappingGroupId: groupId,
          isLocked: false,
          targetMaxDimension: defaultWrapDim,
        });

        frontImg.set({
          ...commonTransform,
          opacity: resolvedFrontOpacity,
        });
        Object.assign(frontImg, {
          id: `${groupId}-front`,
          layerId: groupId,
          name: `Wrapping ${wrapping.name}`,
          assetName: wrapping.name,
          assetId: wrapping.id,
          wrappingId: wrapping.id,
          wrappingName: wrapping.name,
          frontLayerOpacity: resolvedFrontOpacity,
          basePrice: wrapping.basePrice,
          assetCategory: 'wrapping',
          category: 'wrapping',
          layerRole: 'wrapping-front',
          wrappingRole: 'wrapping-front',
          wrappingGroupId: groupId,
          isLocked: false,
          targetMaxDimension: defaultWrapDim,
        });

        applyObjectConstraints(backImg);
        applyObjectConstraints(frontImg);

        canvas.add(backImg, frontImg);
        enforceLayerOrder(canvas);
        syncWrappingPartner(canvas, frontImg);

        canvas.setActiveObject(resolvedFrontOpacity > 0 ? frontImg : backImg);
        canvas.requestRenderAll();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [canvas, artboardSize, syncItemCount, saveHistory]
  );

  // Layer Up within allowed zone (Bunga/Fillers clamped below wrapping-front; Others clamped above wrapping-front)
  const bringForward = useCallback(() => {
    if (!canvas || !activeObject || getObjectMeta(activeObject).isArtboard) return;
    if (isWrappingObject(activeObject)) return;

    if (moveObjectInZone(canvas, activeObject, 'up')) {
      syncItemCount();
      saveHistory();
    }
  }, [canvas, activeObject, syncItemCount, saveHistory]);

  // Layer Down within allowed zone (Others NEVER descend below wrapping-front; Bunga/Fillers NEVER descend below wrapping-back)
  const sendBackward = useCallback(() => {
    if (!canvas || !activeObject || getObjectMeta(activeObject).isArtboard) return;
    if (isWrappingObject(activeObject)) return;

    if (moveObjectInZone(canvas, activeObject, 'down')) {
      syncItemCount();
      saveHistory();
    }
  }, [canvas, activeObject, syncItemCount, saveHistory]);

  const findLayerObjectsById = useCallback(
    (layerId: string): FabricObject[] => {
      if (!canvas) return [];
      const objects = canvas
        .getObjects()
        .filter((obj) => !getObjectMeta(obj).isArtboard);

      const matched = objects.filter((obj) => {
        const meta = getObjectMeta(obj);
        if (isWrappingObject(obj)) {
          const groupKey =
            meta.wrappingGroupId || meta.wrappingId || meta.id || 'wrapping';
          return groupKey === layerId || meta.layerId === layerId;
        }
        return meta.layerId === layerId || meta.id === layerId;
      });
      return matched;
    },
    [canvas]
  );

  const selectLayerById = useCallback(
    (layerId: string) => {
      if (!canvas) return;
      const targets = findLayerObjectsById(layerId);
      if (targets.length === 0) return;

      const selectableTarget =
        targets.find((obj) => obj.selectable && obj.evented) ?? targets[0];
      if (!selectableTarget.visible) {
        targets.forEach((obj) => obj.set('visible', true));
      }
      canvas.setActiveObject(selectableTarget);
      canvas.requestRenderAll();
      setLayerItems(buildLayerSummaries(canvas, selectableTarget));
    },
    [canvas, findLayerObjectsById]
  );

  const moveLayerById = useCallback(
    (layerId: string, direction: 'up' | 'down') => {
      if (!canvas) return;
      const targets = findLayerObjectsById(layerId);
      if (targets.length === 0) return;

      const target = targets[0];
      if (moveObjectInZone(canvas, target, direction)) {
        syncItemCount();
        saveHistory();
      }
    },
    [canvas, findLayerObjectsById, syncItemCount, saveHistory]
  );

  const toggleLayerVisibility = useCallback(
    (layerId: string) => {
      if (!canvas) return;
      const targets = findLayerObjectsById(layerId);
      if (targets.length === 0) return;

      const nextVisible = targets[0].visible === false;
      targets.forEach((obj) => {
        obj.set('visible', nextVisible);
      });
      if (!nextVisible && activeObject && targets.includes(activeObject)) {
        canvas.discardActiveObject();
      }
      canvas.requestRenderAll();
      syncItemCount();
      saveHistory();
    },
    [canvas, findLayerObjectsById, activeObject, syncItemCount, saveHistory]
  );

  const toggleLayerLock = useCallback(
    (layerId: string) => {
      if (!canvas) return;
      const targets = findLayerObjectsById(layerId);
      if (targets.length === 0) return;

      const nextLocked = !Boolean(getObjectMeta(targets[0]).isLocked);
      targets.forEach((obj) => {
        Object.assign(obj, { isLocked: nextLocked });
        applyObjectConstraints(obj);
      });
      canvas.requestRenderAll();
      syncItemCount();
      saveHistory();
    },
    [canvas, findLayerObjectsById, syncItemCount, saveHistory]
  );

  const deleteLayerById = useCallback(
    (layerId: string) => {
      if (!canvas) return;
      const targets = findLayerObjectsById(layerId);
      if (targets.length === 0) return;

      isBatchUpdatingRef.current = true;
      try {
        targets.forEach((obj) => canvas.remove(obj));
        if (activeObject && targets.includes(activeObject)) {
          canvas.discardActiveObject();
        }
        canvas.requestRenderAll();
      } finally {
        isBatchUpdatingRef.current = false;
      }

      syncItemCount();
      saveHistory();
    },
    [canvas, findLayerObjectsById, activeObject, syncItemCount, saveHistory]
  );

  // Flip Horizontal (flips both Depan & Belakang simultaneously if Wrapping is selected)
  const flipHorizontal = useCallback(() => {
    if (!canvas || !activeObject || getObjectMeta(activeObject).isArtboard) return;
    activeObject.set('flipX', !activeObject.flipX);
    if (isWrappingObject(activeObject)) {
      syncWrappingPartner(canvas, activeObject);
    }
    canvas.requestRenderAll();
    saveHistory();
  }, [canvas, activeObject, saveHistory]);

  // Duplicate Bunga item (disabled for Wrapping)
  const duplicateSelectedObject = useCallback(async () => {
    if (!canvas || !activeObject || getObjectMeta(activeObject).isArtboard) return;
    if (isWrappingObject(activeObject)) return;

    const cloned = await activeObject.clone();
    const meta = getObjectMeta(activeObject);
    const lockedScale =
      typeof meta.lockedScale === 'number'
        ? meta.lockedScale
        : activeObject.scaleX || 1;

    cloned.set({
      left: (activeObject.left || artboardSize.width / 2) + 18,
      top: (activeObject.top || artboardSize.height / 2) + 18,
      originX: 'center',
      originY: 'center',
      scaleX: lockedScale,
      scaleY: lockedScale,
    });

    const clonedId = createUid(meta.assetId || 'clone');
    const role = getLayerRole(activeObject);
    const cat = getObjectCategory(activeObject);
    Object.assign(cloned, {
      id: clonedId,
      layerId: clonedId,
      name: meta.name || 'Elemen',
      assetName: meta.assetName || meta.name || 'Elemen',
      fileName: meta.fileName,
      assetId: meta.assetId,
      unitPrice: meta.unitPrice,
      assetCategory: cat,
      category: cat,
      layerRole: role,
      isLocked: false,
      targetMaxDimension: meta.targetMaxDimension,
      lockedScale: isOtherObject(activeObject) ? undefined : lockedScale,
    });

    isBatchUpdatingRef.current = true;
    try {
      applyObjectConstraints(cloned);
      canvas.add(cloned);
      enforceLayerOrder(canvas);
      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
    } finally {
      isBatchUpdatingRef.current = false;
    }

    syncItemCount();
    saveHistory();
  }, [canvas, activeObject, artboardSize, syncItemCount, saveHistory]);

  // Delete Selected Object (deletes both Depan & Belakang simultaneously if Wrapping is selected)
  const deleteSelectedObject = useCallback(() => {
    if (!canvas || !activeObject || getObjectMeta(activeObject).isArtboard) return;

    isBatchUpdatingRef.current = true;
    try {
      if (isWrappingObject(activeObject)) {
        const groupId = getObjectMeta(activeObject).wrappingGroupId;
        const allWrappings = canvas.getObjects().filter((obj) => {
          if (!isWrappingObject(obj)) return false;
          return groupId ? getObjectMeta(obj).wrappingGroupId === groupId : true;
        });
        allWrappings.forEach((w) => canvas.remove(w));
      } else {
        canvas.remove(activeObject);
      }

      canvas.discardActiveObject();
      canvas.requestRenderAll();
    } finally {
      isBatchUpdatingRef.current = false;
    }

    syncItemCount();
    saveHistory();
  }, [canvas, activeObject, syncItemCount, saveHistory]);

  const clearCanvas = useCallback(() => {
    if (!canvas) return;
    const toRemove = canvas
      .getObjects()
      .filter((obj) => !getObjectMeta(obj).isArtboard);
    if (toRemove.length === 0) return;

    isBatchUpdatingRef.current = true;
    try {
      toRemove.forEach((obj) => canvas.remove(obj));
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    } finally {
      isBatchUpdatingRef.current = false;
    }

    syncItemCount();
    saveHistory();
  }, [canvas, syncItemCount, saveHistory]);

  const setZoomLevel = useCallback(
    (newZoomPercent: number) => {
      if (!canvas) return;
      const clampedPercent = Math.min(Math.max(newZoomPercent, 15), 300);
      const scale = clampedPercent / 100;
      const center = new Point(canvas.getWidth() / 2, canvas.getHeight() / 2);
      canvas.zoomToPoint(center, scale);
      canvas.requestRenderAll();
      setZoom(clampedPercent);
    },
    [canvas]
  );

  const syncZoomState = useCallback((newZoomPercent: number) => {
    setZoom(Math.min(Math.max(newZoomPercent, 15), 300));
  }, []);

  const fitToScreen = useCallback(() => {
    fitToScreenRef.current();
  }, []);

  const setFitToScreenFn = useCallback((fn: () => void) => {
    fitToScreenRef.current = fn;
  }, []);

  const exportCanvas = useCallback(
    async (format: 'png' | 'jpg' | 'json') => {
      if (!canvas) return;

      if (format === 'json') {
        const jsonData = JSON.stringify(canvas.toJSON(), null, 2);
        const blob = new Blob([jsonData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bloomcraft-ai-buket-${Date.now()}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return;
      }

      await exportBrandedBouquetImage(canvas, {
        artboardWidth: artboardSize.width,
        artboardHeight: artboardSize.height,
        format,
        scaleMultiplier: 2,
      });
    },
    [canvas, artboardSize]
  );

  // Keyboard Delete / Backspace support on Desktop when in BloomCraft route
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeRoute !== 'bloomcraft') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (activeObject) {
          e.preventDefault();
          deleteSelectedObject();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeRoute, activeObject, deleteSelectedObject]);

  return (
    <CanvasContext.Provider
      value={{
        theme,
        toggleTheme,
        activeRoute,
        setActiveRoute,
        isNavDrawerOpen,
        setIsNavDrawerOpen,
        flowers,
        fillers,
        wrappings,
        others,
        catalogProducts,
        isAssetsLoading,
        isCanvasAssetsReady,
        canvasAssetsProgress,
        assetsError,
        reloadAssets,
        isCatalogLoading,
        catalogError,
        reloadCatalog,
        workshops,
        isWorkshopsLoading,
        workshopsError,
        reloadWorkshops,
        storeSettings,
        selectedKatalogProduct,
        setSelectedKatalogProduct,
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
        builderPreferenceContext,
        setBuilderPreferenceContext,
        openCanvasBuilderFromAi,
        openCanvasBuilderFromProduct,
        openChatBotFromProduct,
        hydrateCanvasFromPreset,
        canvas,
        setCanvas,
        artboardRef,
        setArtboardRef,
        activeObject,
        activeObjectName,
        activeObjectCategory,
        activeCategory,
        setActiveCategory,
        isPriceModalOpen,
        setIsPriceModalOpen,
        artboardSize,
        zoom,
        setZoomLevel,
        syncZoomState,
        fitToScreen,
        setFitToScreenFn,
        itemCount,
        isLayerPanelOpen,
        setIsLayerPanelOpen,
        toggleLayerPanel,
        layerItems,
        selectLayerById,
        moveLayerById,
        toggleLayerVisibility,
        toggleLayerLock,
        deleteLayerById,
        canUndo,
        canRedo,
        undo,
        redo,
        saveHistory,
        addFlowerAsset,
        addFillerAsset,
        addOrReplaceWrapping,
        addOtherAsset,
        bringForward,
        sendBackward,
        flipHorizontal,
        duplicateSelectedObject,
        deleteSelectedObject,
        clearCanvas,
        exportCanvas,
      }}
    >
      {children}
    </CanvasContext.Provider>
  );
};

export function useCanvasContext(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) {
    throw new Error('useCanvasContext must be used within a CanvasProvider');
  }
  return ctx;
}
