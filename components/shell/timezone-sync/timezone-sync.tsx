'use client';

import { useTimezoneSync } from './use-timezone-sync';

/** Renders nothing; keeps the `tz` cookie equal to the browser's zone while mounted. */
export function TimezoneSync() {
  useTimezoneSync();
  return null;
}
