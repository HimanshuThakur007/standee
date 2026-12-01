/**
 * Offline-First Local Cache & Sync Engine
 * Caches active playlists, device settings, and media details locally
 * to ensure 100% uninterrupted playback when network/server is offline.
 */

const CACHE_KEY_PREFIX = 'STANDEE_OFFLINE_CACHE_';
const SERVER_HOST_KEY = 'standee_server_host';

export interface CachedDeviceData {
  deviceId: string;
  deviceData: any;
  lastSyncedAt: string;
}

export function getServerHost(): string {
  const envApiUrl = (import.meta as any).env?.VITE_API_URL;
  const envHost = envApiUrl ? envApiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '') : 'http://localhost:5000';
  try {
    const saved = localStorage.getItem(SERVER_HOST_KEY);
    if (saved && saved.trim()) {
      const trimmed = saved.trim();
      if (trimmed.includes('localhost') || trimmed.includes('127.0.0.1')) {
        if (envHost && !envHost.includes('localhost') && !envHost.includes('127.0.0.1')) {
          localStorage.setItem(SERVER_HOST_KEY, envHost);
          return envHost;
        }
      }
      return trimmed;
    }
  } catch (e) {}
  return envHost;
}

export function setServerHost(host: string): void {
  try {
    let formatted = host.trim();
    if (formatted && !formatted.startsWith('http://') && !formatted.startsWith('https://')) {
      formatted = `http://${formatted}`;
    }
    // strip trailing slash if present
    formatted = formatted.replace(/\/+$/, '');
    localStorage.setItem(SERVER_HOST_KEY, formatted);
  } catch (e) {}
}

export function getApiBaseUrl(): string {
  const host = getServerHost();
  return `${host}/api`;
}

export function saveDeviceCache(deviceId: string, data: any): void {
  try {
    const payload: CachedDeviceData = {
      deviceId,
      deviceData: data,
      lastSyncedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${CACHE_KEY_PREFIX}${deviceId}`, JSON.stringify(payload));
    console.log(' Local cache updated for device:', deviceId);
  } catch (error) {
    console.error('Failed to save to local cache:', error);
  }
}

export function loadDeviceCache(deviceId: string): CachedDeviceData | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${deviceId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (error) {
    console.error('Failed to load from local cache:', error);
    return null;
  }
}

export function clearDeviceCache(deviceId: string): void {
  try {
    localStorage.removeItem(`${CACHE_KEY_PREFIX}${deviceId}`);
  } catch (error) {
    console.error('Failed to clear cache:', error);
  }
}
