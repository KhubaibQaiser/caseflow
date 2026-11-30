// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import { captureLogs } from '@/tests/log-sink';

import { useErrorReason } from './use-error-reason';

const logs = captureLogs();

it('logs the error and classifies it', () => {
  const error = new TypeError('Failed to fetch');
  const { result } = renderHook(() => useErrorReason(error, 'render contact'));
  expect(result.current).toBe('network');
  expect(logs.error).toHaveBeenCalledExactlyOnceWith('render contact', error, {
    digest: undefined,
  });
});
