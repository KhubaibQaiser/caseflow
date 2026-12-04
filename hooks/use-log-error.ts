'use client';

import { useEffect } from 'react';

import { digestOf } from '@/lib/digest-of';
import { logger } from '@/lib/logger';

/** Reports the error an error boundary caught, once per error. */
export function useLogError(error: unknown, operation: string) {
  useEffect(() => {
    logger.error(operation, error, { digest: digestOf(error) });
  }, [error, operation]);
}
