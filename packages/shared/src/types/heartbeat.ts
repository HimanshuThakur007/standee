export interface HeartbeatPayload {
  deviceId: string;
  pairingCode?: string;
  currentPlayingMediaId?: string;
  storageUsedMb: number;
  storageTotalMb: number;
  appVersion: string;
  ipAddress?: string;
}

export interface HeartbeatResponse {
  success: boolean;
  serverTime: string;
  command?: 'RELOAD' | 'REBOOT' | 'CLEAR_CACHE' | 'NONE';
  playlistUpdated: boolean;
  activePlaylistId?: string | null;
}
