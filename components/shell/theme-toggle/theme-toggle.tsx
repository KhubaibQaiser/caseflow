'use client';

import { Suspense, lazy } from 'react';

import { ThemeButton } from './theme-button';
import { useThemeToggle } from './use-theme-toggle';

/** Starts loading the menu code; the stand-in calls it on hover and focus. */
const preloadThemeMenu = () => import('./theme-menu');
const ThemeMenu = lazy(() =>
  preloadThemeMenu().then((m) => ({ default: m.ThemeMenu })),
);

/** Icon button + menu. The server renders "System" and the browser refines it after hydration. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, label, wantOpen, preload, request } =
    useThemeToggle(preloadThemeMenu);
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
