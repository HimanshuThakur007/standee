export type MediaType = 'IMAGE' | 'VIDEO' | 'WEB_URL';

export interface MediaItem {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  sizeBytes: number;
  durationSeconds: number;
  width?: number;
  height?: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateMediaDto {
  name: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  sizeBytes: number;
  durationSeconds: number;
  tags?: string[];
}
