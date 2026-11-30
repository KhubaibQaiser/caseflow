'use client';

import { Suspense, lazy, useSyncExternalStore } from 'react';

import { useLazyMenu } from '@/components/use-lazy-menu';
import { themeLabel, type Theme } from '@/lib/theme-label';

import { ThemeButton } from './theme-button';
import { readDark, readTheme, subscribe, subscribeDark } from './theme-store';

/** Starts loading the menu code; the stand-in calls it on hover and focus. */
const preloadThemeMenu = () => import('./theme-menu');
const ThemeMenu = lazy(preloadThemeMenu);

/** Icon button + menu. The server renders "System" and the browser refines it after hydration. */
export function ThemeToggle({ className }: { className?: string }) {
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
  const { wantOpen, preload, request } = useLazyMenu(preloadThemeMenu);
  const label = themeLabel(theme, systemDark);
  return (
    <Suspense
      fallback={
        <ThemeButton
          label={label}
          className={className}
          onPointerEnter={preload}
          onFocus={preload}
          onClick={request}
        />
      }
    >
      <ThemeMenu
        theme={theme}
        label={label}
        className={className}
        defaultOpen={wantOpen}
      />
    </Suspense>
  );
}
