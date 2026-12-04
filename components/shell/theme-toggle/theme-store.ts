import { MEDIA_DARK } from '../../media';
import { readMedia, subscribeMedia } from '@/hooks/use-media-query';
import type { Theme } from '@/lib/theme-label';

// The html attribute is the source of truth, so every mounted toggle (top bar and corner) agrees.
const listeners = new Set<() => void>();
export const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
export const notify = () => listeners.forEach((l) => l());

export const readTheme = (): Theme => {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : 'system';
};

export const subscribeDark = subscribeMedia(MEDIA_DARK);
export const readDark = () => readMedia(MEDIA_DARK);
