'use client';

import { useTransition } from 'react';

/** Runs a retry inside a transition, so the error screen can show it pending. */
export function useErrorRetry(retry: () => void) {
  const [retrying, startTransition] = useTransition();
  return { retrying, onRetry: () => startTransition(retry) };
}
