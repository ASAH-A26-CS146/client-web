import type {
  FillerAssetItem,
  FlowerAssetItem,
  OtherAssetItem,
  WrappingAssetItem,
} from '../types/api.types';

export interface AssetPreloadProgress {
  loadedCount: number;
  totalCount: number;
}

const PRELOAD_TIMEOUT_MS = 12000;
const preloadedImagesCache = new Map<string, HTMLImageElement>();

/**
 * Mengembalikan elemen HTMLImageElement yang sudah selesai di-preload di memori (jika tersedia).
 */
export function getPreloadedImage(url: string): HTMLImageElement | null {
  return preloadedImagesCache.get(url) ?? null;
}

function loadSingleImageWithCors(url: string): Promise<HTMLImageElement | null> {
  const cached = preloadedImagesCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  const attemptLoad = (
    targetUrl: string,
    useCors: boolean
  ): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors) {
        img.crossOrigin = 'anonymous';
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error(`Timeout memuat gambar: ${targetUrl}`));
        }
      }, PRELOAD_TIMEOUT_MS);

      img.onload = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(img);
        }
      };

      img.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error(`Gagal memuat gambar: ${targetUrl}`));
        }
      };

      img.src = targetUrl;
    });

  return attemptLoad(url, true)
    .then((img) => {
      preloadedImagesCache.set(url, img);
      return img;
    })
    .catch(async () => {
      // Coba ulang dengan parameter ?_cors=1 untuk melewati cache browser non-CORS (immutable S3)
      const separator = url.includes('?') ? '&' : '?';
      const corsRetryUrl = `${url}${separator}_cors=1`;
      try {
        const retryImg = await attemptLoad(corsRetryUrl, true);
        preloadedImagesCache.set(url, retryImg);
        return retryImg;
      } catch (err) {
        console.warn(`[assetPreloader] Gagal preload gambar "${url}":`, err);
        return null;
      }
    });
}

/**
 * Memuat seluruh URL gambar bunga, filler, wrapping (frontImageUrl, backImageUrl), dan others
 * secara paralel ke memori browser dengan `crossOrigin = 'anonymous'` sebelum kanvas dibuka.
 */
export async function preloadCanvasAssets(
  flowers: FlowerAssetItem[],
  fillers: FillerAssetItem[],
  wrappings: WrappingAssetItem[],
  others: OtherAssetItem[],
  onProgress?: (progress: AssetPreloadProgress) => void
): Promise<void> {
  const urlSet = new Set<string>();

  for (const flower of flowers) {
    if (flower.imageUrl) urlSet.add(flower.imageUrl);
    if (flower.thumbnailUrl) urlSet.add(flower.thumbnailUrl);
  }

  for (const filler of fillers) {
    if (filler.imageUrl) urlSet.add(filler.imageUrl);
    if (filler.thumbnailUrl) urlSet.add(filler.thumbnailUrl);
  }

  for (const wrap of wrappings) {
    if (wrap.frontImageUrl) urlSet.add(wrap.frontImageUrl);
    if (wrap.backImageUrl) urlSet.add(wrap.backImageUrl);
  }

  for (const other of others) {
    if (other.imageUrl) urlSet.add(other.imageUrl);
    if (other.thumbnailUrl) urlSet.add(other.thumbnailUrl);
  }

  const urls = Array.from(urlSet);
  const totalCount = urls.length;
  let loadedCount = 0;

  onProgress?.({ loadedCount, totalCount });

  if (totalCount === 0) {
    return;
  }

  await Promise.all(
    urls.map(async (url) => {
      await loadSingleImageWithCors(url);
      loadedCount += 1;
      onProgress?.({ loadedCount, totalCount });
    })
  );
}
