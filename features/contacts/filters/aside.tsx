'use client';

import X from 'lucide-react/icons/x';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { Button } from '@/components/ui/button';

import { useAside } from './use-aside';

export function Aside({
  closing,
  title,
  actions,
  footer,
  children,
  onClose,
  focusOnOpen,
}: {
  closing: boolean;
  title: ReactNode;
  actions: ReactNode;
  footer: ReactNode;
  children: ReactNode;
  onClose(): void;
  focusOnOpen?: boolean;
}) {
  const ref = useAside(onClose, focusOnOpen);
  return (
    <>
      <div
        data-filters-backdrop
        aria-hidden
        data-closing={closing || undefined}
        onClick={onClose}
        // Fixed: it dims the page without touching layout. Restored-on-load skips the fade (focusOnOpen is false then).
        className={cn(
          'bg-panel-scrim fixed inset-0 z-30 max-lg:hidden',
          focusOnOpen && 'animate-scrim-in',
          'data-closing:animate-scrim-out',
        )}
      />
      <aside
        ref={ref}
        id="filters-panel"
        aria-label="Filters"
        tabIndex={-1}
        aria-hidden={closing || undefined}
        data-closing={closing || undefined}
        // Fixed to the window edge, over the page and out of flow, so opening it never moves anything. Slides in and out (tokens go to none under reduced motion).
        className={cn(
          focusOnOpen && 'animate-panel-in',
          'bg-panel border-line shadow-overlay data-closing:animate-panel-out fixed inset-y-0 right-0 z-40 flex w-64 flex-col border-l outline-none max-lg:hidden',
        )}
      >
        <header className="border-line bg-panel flex items-center justify-between gap-3 border-b py-2.5 pr-2.5 pl-4">
          <h2 className="text-ink m-0 text-sm font-semibold">{title}</h2>
          <div className="flex items-center gap-2">
            {actions}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close filters"
              onClick={onClose}
              className="size-8 border-transparent bg-transparent"
            >
              <X aria-hidden className="size-4" />
            </Button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {children}
        </div>
        <footer className="border-line bg-surface flex gap-2 border-t px-4 py-3">
          {footer}
        </footer>
      </aside>
    </>
  );
}
