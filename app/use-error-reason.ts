'use client';

import { useLogError } from '@/components/use-log-error';

import { reasonClass, useOffline } from './error-content';
import type { ReasonClass } from './error-content';

/** Reports the caught error and says which kind it was, for a screen that words its own reasons. */
export function useErrorReason(error: unknown, operation: string): ReasonClass {
  useLogError(error, operation);
  return reasonClass(error, useOffline());
}
