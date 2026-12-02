// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({
  pathname: '/contacts/abc',
  params: { id: 'abc' } as Record<string, string | string[]>,
}));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useParams: () => nav.params,
}));
const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/client', () => ({ track }));

import { routePattern, usePageview } from './use-pageview';

beforeEach(() => {
  track.mockClear();
  nav.pathname = '/contacts/abc';
  nav.params = { id: 'abc' };
});

describe('usePageview', () => {
  it('sends the route pattern once on first load', () => {
    renderHook(() => usePageview());
    expect(track).toHaveBeenCalledExactlyOnceWith('$pageview', {
      route: '/contacts/[id]',
    });
  });

  it('sends nothing again on a re-render with the same path (a query-only change)', () => {
    const { rerender } = renderHook(() => usePageview());
    rerender();
    rerender();
    expect(track).toHaveBeenCalledTimes(1);
  });

  it('sends once more per path change', () => {
    const { rerender } = renderHook(() => usePageview());
    nav.pathname = '/contacts/xyz';
    nav.params = { id: 'xyz' };
    rerender();
    nav.pathname = '/pipeline';
    nav.params = {};
    rerender();
    expect(track.mock.calls.map((c) => c[1])).toEqual([
      { route: '/contacts/[id]' },
      { route: '/contacts/[id]' },
      { route: '/pipeline' },
    ]);
  });
});

describe('routePattern', () => {
  it('names each param and leaves static segments', () => {
    expect(routePattern('/contacts/abc/edit', { id: 'abc' })).toBe(
      '/contacts/[id]/edit',
    );
  });

  it('names a catch-all param', () => {
    expect(routePattern('/a/b', { missing: ['a', 'b'] })).toBe(
      '/[...missing]',
    );
  });

  it('matches an encoded segment', () => {
    expect(routePattern('/contacts/a%20b', { id: 'a b' })).toBe(
      '/contacts/[id]',
    );
  });

  it('never leaks a value it cannot place', () => {
    expect(routePattern('/contacts/abc', { id: 'zzz' })).toBe('/(unmatched)');
  });
});
