import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStableCallback } from './use-stable-callback';

describe('useStableCallback', () => {
  it('keeps one identity and runs the latest function', () => {
    const { result, rerender } = renderHook(
      ({ n }) => useStableCallback(() => n),
      { initialProps: { n: 1 } },
    );
    const first = result.current;
    expect(first()).toBe(1);
    rerender({ n: 2 });
    expect(result.current).toBe(first);
    expect(first()).toBe(2);
  });
});
