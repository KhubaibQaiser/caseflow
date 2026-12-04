// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { consoleSink, setLogSink } from '@/lib/logger';

import { useLogError } from './use-log-error';

afterEach(() => setLogSink(consoleSink));

it('logs an error once, with its digest', () => {
  const sink = { error: vi.fn(), warn: vi.fn() };
  setLogSink(sink);
  const error = Object.assign(new Error('x'), { digest: 'd1' });
  const { rerender } = renderHook(() => useLogError(error, 'render page'));
  rerender();
  expect(sink.error).toHaveBeenCalledExactlyOnceWith('render page', error, {
    digest: 'd1',
  });
});
