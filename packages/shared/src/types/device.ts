export type DeviceStatus = 'ONLINE' | 'OFFLINE' | 'SYNCING' | 'MAINTENANCE';
export type DeviceOrientation = 'PORTRAIT' | 'LANDSCAPE';
export type DevicePlatform = 'ANDROID' | 'IOS' | 'WINDOWS' | 'MACOS' | 'WEB';

export interface Device {
  id: string;
  name: string;
  pairingCode: string;
  isPaired: boolean;
  status: DeviceStatus;
  platform: DevicePlatform;
  orientation: DeviceOrientation;
  resolution: string; // e.g. "1080x1920"
  location: string;
  ipAddress: string;
  activePlaylistId?: string | null;
  lastSeenAt: string;
  storageUsedMb: number;
  storageTotalMb: number;
  appVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterDeviceDto {
  name: string;
  location: string;
  platform: DevicePlatform;
  orientation: DeviceOrientation;
  resolution: string;
}

export interface PairDeviceDto {
  pairingCode: string;
}
