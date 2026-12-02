import { Itinerary } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import { getPreloadedAudioPath, TtsVoiceName } from './geminiService';

/** Debe coincidir con el cacheName declarado en vite.config.ts (workbox runtimeCaching). */
export const OFFLINE_CACHE_NAME = 'mnac-offline-tours-v1';
const REGISTRY_KEY = 'mnac_offline_tours_v1';

export interface OfflineTourRecord {
  tourId: string;
  voice: TtsVoiceName;
  files: string[];
  bytes: number;
  savedAt: string;
}

type Registry = Record<string, OfflineTourRecord>;

export function isOfflineSupported(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

function readRegistry(): Registry {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg: Registry) {
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(reg));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('mnac-offline-registry-change'));
}

export function getOfflineTour(tourId: string): OfflineTourRecord | undefined {
  return readRegistry()[tourId];
}

export function getTourAssetUrls(tour: Itinerary, voice: TtsVoiceName): string[] {
  const urls = new Set<string>();
  if (tour.coverImage) urls.add(tour.coverImage);
  tour.stops.forEach((artId) => {
    const art = ARTWORKS_DATA.find((a) => a.id === artId);
    if (!art) return;
    urls.add(getPreloadedAudioPath(art.id, voice));
    if (art.imageUrl) urls.add(art.imageUrl);
  });
  return Array.from(urls);
}

function toAbsolute(url: string): string {
  return new URL(url, window.location.href).href;
}

/**
 * Descarga audios + imágenes del recorrido en CacheStorage.
 * El service worker (Workbox CacheFirst sobre la misma caché) los servirá sin conexión.
 */
export async function downloadTourForOffline(
  tour: Itinerary,
  voice: TtsVoiceName,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<OfflineTourRecord> {
  if (!isOfflineSupported()) {
    throw new Error('Tu navegador no permite guardar contenido sin conexión.');
  }

  const cache = await caches.open(OFFLINE_CACHE_NAME);
  const urls = getTourAssetUrls(tour, voice);
  const stored: string[] = [];
  let bytes = 0;
  let done = 0;
  onProgress(0, urls.length);

  for (const url of urls) {
    if (signal?.aborted) throw new DOMException('Descarga cancelada', 'AbortError');
    const abs = toAbsolute(url);
    const sameOrigin = new URL(abs).origin === window.location.origin;
    try {
      const existing = await cache.match(abs);
      if (existing) {
        stored.push(abs);
      } else {
        const res = await fetch(abs, sameOrigin ? { signal } : { mode: 'no-cors', signal });
        const ct = res.headers.get('content-type') || '';
        // Evitar cachear el fallback HTML del SPA en lugar de un MP3 inexistente
        const isValid = res.type === 'opaque' || (res.ok && !ct.includes('text/html'));
        if (isValid) {
          const len = Number(res.headers.get('content-length') || 0);
          await cache.put(abs, res.clone());
          bytes += len;
          stored.push(abs);
        }
      }
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') throw err;
      // Continuar con el resto de archivos
    }
    done += 1;
    onProgress(done, urls.length);
  }

  const record: OfflineTourRecord = {
    tourId: tour.id,
    voice,
    files: stored,
    bytes,
    savedAt: new Date().toISOString()
  };
  const reg = readRegistry();
  reg[tour.id] = record;
  writeRegistry(reg);
  return record;
}

export async function removeOfflineTour(tourId: string): Promise<void> {
  const reg = readRegistry();
  const record = reg[tourId];
  if (!record) return;

  // Conservar archivos compartidos con otros tours descargados
  const stillUsed = new Set(
    Object.values(reg)
      .filter((r) => r.tourId !== tourId)
      .flatMap((r) => r.files)
  );

  if (isOfflineSupported()) {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    await Promise.all(
      record.files.filter((f) => !stillUsed.has(f)).map((f) => cache.delete(f))
    );
  }

  delete reg[tourId];
  writeRegistry(reg);
}

/** Comprueba si un recurso concreto está disponible sin conexión. */
export async function isCachedOffline(url: string): Promise<boolean> {
  if (!isOfflineSupported()) return false;
  try {
    const hit = await caches.match(toAbsolute(url));
    return Boolean(hit);
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
