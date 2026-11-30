'use client';

import { useRouter } from 'next/navigation';

import { digestOf } from '@/lib/digest-of';

import { useErrorReason } from './use-error-reason';
import { useErrorRetry } from './use-error-retry';

/** What the page-level error screen needs: the reason class, the digest, and a retry that refetches first. */
export function useErrorContent(error: unknown, reset: () => void) {
  const router = useRouter();
  const kind = useErrorReason(error, 'render page');
  // reset() alone re-renders stale server data; refresh refetches it first (spec 8.8).
  const { retrying, onRetry } = useErrorRetry(() => {
    router.refresh();
    reset();
  });
  return { kind, digest: digestOf(error), retrying, onRetry };
}
