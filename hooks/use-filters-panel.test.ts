import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { mediaQueryList } from '@/tests/stub-media';

import { useIsDesktop } from './use-filters-panel';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useIsDesktop', () => {
  it('asks for Tailwind’s lg breakpoint in rem, like the CSS that shows the side panel', () => {
    // The panel carries max-lg:hidden (64rem). A px query would disagree with it for anyone whose
    // browser default font size isn't 16px: the script would open a panel that CSS hides.
    const matchMedia = vi.fn((query: string) => mediaQueryList(query, true));
    vi.stubGlobal('matchMedia', matchMedia);
    const { result } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith('(min-width: 64rem)');
    expect(matchMedia).not.toHaveBeenCalledWith('(min-width: 1024px)');
  });
});
