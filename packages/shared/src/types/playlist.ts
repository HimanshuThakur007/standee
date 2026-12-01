import { MediaItem } from './media.js';

export type TransitionEffect = 'NONE' | 'FADE' | 'SLIDE_LEFT' | 'ZOOM';
export type LayoutTemplate = 'FULLSCREEN' | 'SPLIT_RIGHT_BAR' | 'SPLIT_BOTTOM_TICKER';

export interface PlaylistItem {
  id: string;
  playlistId: string;
  mediaId: string;
  media?: MediaItem;
  orderIndex: number;
  durationSeconds: number;
  transition: TransitionEffect;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  layout: LayoutTemplate;
  tickerText?: string;
  items: PlaylistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlaylistDto {
  name: string;
  description?: string;
  layout?: LayoutTemplate;
  tickerText?: string;
  items: {
    mediaId: string;
    orderIndex: number;
    durationSeconds: number;
    transition?: TransitionEffect;
  }[];
}
