import { afterEach, describe, expect, it, vi } from 'vitest';

import { mediaQueryList, stubMedia } from './stub-media';

afterEach(() => vi.unstubAllGlobals());

describe('stubMedia', () => {
  it('gives every query the same answer', () => {
    stubMedia(true);
    expect(matchMedia('(min-width: 48rem)').matches).toBe(true);
    stubMedia(false);
    expect(matchMedia('(min-width: 48rem)').matches).toBe(false);
  });

  it('answers per query when given a function, and echoes the query', () => {
    stubMedia((q) => q.includes('min-width'));
    expect(matchMedia('(min-width: 48rem)').matches).toBe(true);
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    expect(matchMedia('(min-width: 48rem)').media).toBe('(min-width: 48rem)');
  });

  it('builds a list whose listeners can be called and do nothing', () => {
    const mq = mediaQueryList('(x)', true);
    expect(() => {
      mq.addEventListener('change', () => {});
      mq.removeEventListener('change', () => {});
    }).not.toThrow();
  });
});
