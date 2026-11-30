import { afterEach, beforeEach, vi } from 'vitest';

import { consoleSink, setLogSink } from '@/lib/logger';

/** Routes the logger to spies for the tests in this scope, so a logged failure is asserted, not printed. */
export function captureLogs() {
  const sink = { error: vi.fn(), warn: vi.fn() };
  beforeEach(() => setLogSink(sink));
  afterEach(() => setLogSink(consoleSink));
  return sink;
}
