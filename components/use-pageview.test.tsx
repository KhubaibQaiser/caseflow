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

import * as client from '@/lib/analytics/client';

import { usePageview } from './use-pageview';

const capture = vi.fn();

beforeEach(async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  capture.mockClear();
  nav.pathname = '/contacts/abc';
  nav.params = { id: 'abc' };
  // The real client with a stub SDK: the route pattern is built where the SDK is.
  client.setSdkLoader(async () => ({
    init: vi.fn(),
    capture: (event, props) => {
      capture(event, props);
      return undefined;
    },
    captureException: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
  }));
  await client.loadSdk();
});

describe('usePageview', () => {
  it('sends $pageview with the route pattern once on first load', () => {
    renderHook(() => usePageview());
    expect(capture).toHaveBeenCalledExactlyOnceWith('$pageview', {
      route: '/contacts/[id]',
    });
  });

  it('sends nothing again on a re-render with the same path (a query-only change)', () => {
    const { rerender } = renderHook(() => usePageview());
    rerender();
    rerender();
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it('sends once more per path change', () => {
    const { rerender } = renderHook(() => usePageview());
    nav.pathname = '/contacts/xyz';
    nav.params = { id: 'xyz' };
    rerender();
    nav.pathname = '/pipeline';
    nav.params = {};
    rerender();
    expect(capture.mock.calls.map((c) => c[1])).toEqual([
      { route: '/contacts/[id]' },
      { route: '/contacts/[id]' },
      { route: '/pipeline' },
    ]);
  });
});
