// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useErrorRetry } from './use-error-retry';

it('runs the retry from onRetry', () => {
  const retry = vi.fn();
  const { result } = renderHook(() => useErrorRetry(retry));
  expect(result.current.retrying).toBe(false);
  act(() => result.current.onRetry());
  expect(retry).toHaveBeenCalledOnce();
  expect(result.current.retrying).toBe(false);
});
