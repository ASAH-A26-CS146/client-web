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
  INITIAL_CHAT_MESSAGES,
  INITIAL_SUGGESTED_FOLLOW_UPS,
  requestChatBotResponse,
} from '../services/chatService';
import type {
  AppRouteId,
  CanvasAssetsProgress,
  CanvasContextValue,
  CanvasLayerSummary,
  CatalogCategory,
  ChatErrorState,
  ChatMessage,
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
  const [activeRoute, setActiveRouteState] = useState<AppRouteId>(DEFAULT_ROUTE_ID);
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

  // ChatBot State (powered by src/services/chatService.ts)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    INITIAL_CHAT_MESSAGES
  );
  const [isChatTyping, setIsChatTyping] = useState<boolean>(false);
  const [chatError, setChatError] = useState<ChatErrorState | null>(null);
  const [activeFollowUps, setActiveFollowUps] = useState<string[]>(
    INITIAL_SUGGESTED_FOLLOW_UPS
  );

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
            if (err instanceof ApiClientError && err.httpStatus === 404) {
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

  const executeChatRequest = useCallback(
    async (promptText: string, historyToUse: ChatMessage[]) => {
      setIsChatTyping(true);
      setChatError(null);

      try {
        const apiRes = await requestChatBotResponse(promptText, historyToUse);
        const aiMsg: ChatMessage = {
          id: createUid('msg-ai'),
          sender: 'ai',
          text: apiRes.replyText,
          timestamp: getTimeLabel(),
          suggestedFollowUps: apiRes.suggestedFollowUps,
          recommendedProductIds: apiRes.recommendedProductIds,
          suggestedAction: apiRes.suggestedAction,
        };

        setChatMessages((prev) => [...prev, aiMsg]);
        if (apiRes.suggestedFollowUps && apiRes.suggestedFollowUps.length > 0) {
          setActiveFollowUps(apiRes.suggestedFollowUps);
        }
      } catch (err) {
        if (err instanceof ApiClientError) {
          setChatError({
            code: err.code,
            userMessage: err.userMessage,
            retryable: err.retryable,
            failedPrompt: promptText,
          });
        } else {
          setChatError({
            code: 'NETWORK_OFFLINE',
            userMessage:
              'Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi.',
            retryable: true,
            failedPrompt: promptText,
          });
        }
      } finally {
        setIsChatTyping(false);
      }
    },
    []
  );

  const sendChatMessage = useCallback(
    (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: createUid('msg-user'),
        sender: 'user',
        text: trimmed,
        timestamp: getTimeLabel(),
      };

      const updatedHistory = [...chatMessagesRef.current, userMsg];
      setChatMessages(updatedHistory);
      void executeChatRequest(trimmed, updatedHistory);
    },
    [executeChatRequest]
  );

  const retryLastChatMessage = useCallback(() => {
    if (!chatError || isChatTyping) return;
    void executeChatRequest(chatError.failedPrompt, chatMessagesRef.current);
  }, [chatError, isChatTyping, executeChatRequest]);

  const resetChatMessages = useCallback(() => {
    const customWelcome = storeSettings?.aiAssistantConfig?.welcomeMessage?.trim();
    const customFollowUps =
      storeSettings?.aiAssistantConfig?.defaultSuggestedFollowUps &&
      storeSettings.aiAssistantConfig.defaultSuggestedFollowUps.length > 0
        ? storeSettings.aiAssistantConfig.defaultSuggestedFollowUps
        : INITIAL_SUGGESTED_FOLLOW_UPS;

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
          : 155;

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
          : 140;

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
        isChatTyping,
        chatError,
        activeFollowUps,
        sendChatMessage,
        retryLastChatMessage,
        resetChatMessages,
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
