import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLazyMenu } from './use-lazy-menu';

describe('useLazyMenu', () => {
  it('starts the load on preload', () => {
    const load = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() => useLazyMenu(load));
    act(() => result.current.preload());
    expect(load).toHaveBeenCalledOnce();
  });

  it('wants the menu open only after a request', () => {
    const { result } = renderHook(() => useLazyMenu(() => Promise.resolve({})));
    expect(result.current.wantOpen).toBe(false);
    act(() => result.current.request());
    expect(result.current.wantOpen).toBe(true);
  });
});
