'use client';

import { useEffect, useRef } from 'react';

/** Focus the side panel when asked, and close it on Esc from anywhere in the document. */
export function useAside(onClose: () => void, focusOnOpen?: boolean) {
  const ref = useRef<HTMLElement>(null);
  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });
  useEffect(() => {
    if (focusOnOpen) ref.current?.focus();
  }, [focusOnOpen]);
  useEffect(() => {
    // Document-wide, so Esc works wherever focus is. A calendar portaled out of the panel dismisses itself on Esc and marks the event handled.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) latestClose.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return ref;
}
