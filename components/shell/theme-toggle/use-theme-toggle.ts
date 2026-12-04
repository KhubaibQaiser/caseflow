import { useSyncExternalStore } from 'react';

import { useLazyMenu } from '@/components/use-lazy-menu';
import { themeLabel, type Theme } from '@/lib/theme-label';

import { readDark, readTheme, subscribe, subscribeDark } from './theme-store';

/** The stored theme, its button label, and the lazy-menu handles. `load` starts the menu's code. */
export function useThemeToggle(load: () => Promise<unknown>) {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    readTheme,
    () => 'system',
  );
  const systemDark = useSyncExternalStore<boolean | null>(
    subscribeDark,
    readDark,
    () => null,
  );
  const lazyMenu = useLazyMenu(load);
  return { theme, label: themeLabel(theme, systemDark), ...lazyMenu };
}
