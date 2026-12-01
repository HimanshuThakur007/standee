export const API_ENDPOINTS = {
  DEVICES: '/api/devices',
  DEVICE_PAIR: '/api/devices/pair',
  DEVICE_HEARTBEAT: '/api/devices/heartbeat',
  DEVICE_ACTIVE_PLAYLIST: (id: string) => `/api/devices/${id}/playlist`,
  MEDIA: '/api/media',
  PLAYLISTS: '/api/playlists',
  SCHEDULES: '/api/schedules',
  STATS: '/api/stats',
} as const;
