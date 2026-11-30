'use client';

import { useLogError } from '@/components/use-log-error';

import { reasonClass } from './reason-class';
import type { ReasonClass } from './reason-class';
import { useOffline } from './use-offline';

/** Reports the caught error and says which kind it was, for a screen that words its own reasons. */
export function useErrorReason(error: unknown, operation: string): ReasonClass {
  useLogError(error, operation);
  return reasonClass(error, useOffline());
}
