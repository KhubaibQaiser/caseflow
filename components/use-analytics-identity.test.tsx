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
