// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({ identify: vi.fn(), reset: vi.fn() }));
vi.mock('@/lib/analytics/client', () => client);

import { useAnalyticsIdentity } from './use-analytics-identity';

beforeEach(() => Object.values(client).forEach((f) => f.mockClear()));

it('identifies the viewer by id and role', () => {
  renderHook(() => useAnalyticsIdentity('u1', 'admin'));
  expect(client.identify).toHaveBeenCalledExactlyOnceWith('u1', 'admin');
  expect(client.reset).not.toHaveBeenCalled();
});

it('resets when the shell goes away (sign-out)', () => {
  const { unmount } = renderHook(() => useAnalyticsIdentity('u1', 'admin'));
  unmount();
  expect(client.reset).toHaveBeenCalledTimes(1);
});

it('under Strict Mode ends identified once, with the latest role', async () => {
  const { StrictMode } = await import('react');
  const { renderHook: render } = await import('@testing-library/react');
  const calls: string[] = [];
  client.identify.mockImplementation((id: string, role: string) =>
    calls.push(`identify ${id} ${role}`),
  );
  client.reset.mockImplementation(() => calls.push('reset'));
  const { rerender } = render(
    ({ role }: { role: 'admin' | 'viewer' }) =>
      useAnalyticsIdentity('u1', role),
    { wrapper: StrictMode, initialProps: { role: 'admin' as const } },
  );
  rerender({ role: 'viewer' as unknown as 'admin' });
  // Each identify is preceded by a reset, so the last state is "u1 as viewer" and no admin role survives.
  expect(calls.at(-1)).toBe('identify u1 viewer');
  expect(calls.slice(0, 3)).toEqual([
    'identify u1 admin',
    'reset',
    'identify u1 admin',
  ]);
  const last = calls.lastIndexOf('identify u1 viewer');
  expect(calls[last - 1]).toBe('reset');
  expect(calls.filter((c) => c === 'identify u1 viewer')).toHaveLength(1);
});
