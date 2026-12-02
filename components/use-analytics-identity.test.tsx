// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  viewer: { id: 'u1', role: 'admin' as 'admin' | 'viewer' },
  push: vi.fn(),
}));
vi.mock('@/lib/auth/permissions-context', () => ({ useViewer: () => m.viewer }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: m.push }),
  usePathname: () => '/pipeline',
}));
const client = vi.hoisted(() => ({
  identify: vi.fn(),
  reset: vi.fn(),
  track: vi.fn(),
}));
vi.mock('@/lib/analytics/client', () => client);

import { useAnalyticsIdentity } from './use-analytics-identity';
import { useSessionExpired } from './use-session-expired';

beforeEach(() => {
  Object.values(client).forEach((f) => f.mockClear());
  m.viewer = { id: 'u1', role: 'admin' };
});

it('identifies the viewer by id and role', () => {
  renderHook(() => useAnalyticsIdentity());
  expect(client.identify).toHaveBeenCalledExactlyOnceWith('u1', 'admin');
  expect(client.reset).not.toHaveBeenCalled();
});

it('resets when the shell goes away (sign-out)', () => {
  const { unmount } = renderHook(() => useAnalyticsIdentity());
  unmount();
  expect(client.reset).toHaveBeenCalledTimes(1);
});

it('sends session_expired with the role, then resets, when the session expires', () => {
  renderHook(() => useAnalyticsIdentity());
  const expire = renderHook(() => useSessionExpired()).result.current;
  expire();
  expect(client.track).toHaveBeenCalledExactlyOnceWith('session_expired', {
    role: 'admin',
  });
  expect(client.reset).toHaveBeenCalledTimes(1);
  expect(client.track.mock.invocationCallOrder[0]).toBeLessThan(
    client.reset.mock.invocationCallOrder[0] ?? 0,
  );
  expect(m.push).toHaveBeenCalled();
});

it('stops listening once unmounted', () => {
  const { unmount } = renderHook(() => useAnalyticsIdentity());
  unmount();
  client.track.mockClear();
  renderHook(() => useSessionExpired()).result.current();
  expect(client.track).not.toHaveBeenCalled();
});
