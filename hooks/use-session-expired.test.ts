// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const sessionExpired = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/client', () => ({ sessionExpired }));

import { useSessionExpired } from './use-session-expired';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/contacts/c1',
}));

it('returns to this page by default', () => {
  renderHook(() => useSessionExpired()).result.current();
  expect(push).toHaveBeenLastCalledWith(
    '/login?reason=expired&next=%2Fcontacts%2Fc1',
  );
});

it('returns to the path it is given', () => {
  renderHook(() => useSessionExpired()).result.current('/pipeline?q=a');
  expect(push).toHaveBeenLastCalledWith(
    '/login?reason=expired&next=%2Fpipeline%3Fq%3Da',
  );
});

it('tells analytics the session expired before it navigates', () => {
  push.mockClear();
  sessionExpired.mockClear();
  renderHook(() => useSessionExpired()).result.current();
  expect(sessionExpired).toHaveBeenCalledTimes(1);
  expect(sessionExpired.mock.invocationCallOrder[0]).toBeLessThan(
    push.mock.invocationCallOrder[0] ?? 0,
  );
});
