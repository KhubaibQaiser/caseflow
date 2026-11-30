'use client';

import { useCallback } from 'react';

import { reportFailure } from '@/components/report-failure';
import { useSessionExpired } from '@/components/use-session-expired';
import { attempt } from '@/lib/attempt';
import type { Failure, Result } from '@/lib/contracts/result';

/** A Server Action that never reached the server is a failed save, not a crash. */
export const attemptWrite = <T>(run: () => Promise<Result<T>>, what: string) =>
  attempt(run, what, `Couldn't ${what}. Check your connection and retry.`);

/** Toasts a failed write; an expired session goes to sign-in instead. `noun` finishes "You don't have permission to ...". */
export function useReportFailure() {
  const expired = useSessionExpired();
  return useCallback(
    (error: Failure, noun: string, retry: () => void) =>
      reportFailure(
        error,
        { noun, gone: "This contact doesn't exist any more." },
        () => expired(),
        retry,
      ),
    [expired],
  );
}
