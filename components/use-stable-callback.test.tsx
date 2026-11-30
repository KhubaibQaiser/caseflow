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

  it('passes its arguments through and returns the result', () => {
    const { result } = renderHook(() =>
      useStableCallback((a: number, b: string) => `${b}${a}`),
    );
    expect(result.current(7, 'x')).toBe('x7');
  });

  it('returns a promise from an async function untouched', async () => {
    const { result } = renderHook(() =>
      useStableCallback(async (n: number) => n * 2),
    );
    await expect(result.current(4)).resolves.toBe(8);
  });

  it('runs the latest function on the identity captured before a re-render', () => {
    const { result, rerender } = renderHook(
      ({ k }) => useStableCallback((n: number) => n * k),
      { initialProps: { k: 2 } },
    );
    const captured = result.current;
    expect(captured(3)).toBe(6);
    rerender({ k: 10 });
    expect(result.current).toBe(captured);
    expect(captured(3)).toBe(30);
  });
});
