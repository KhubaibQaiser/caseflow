// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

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
