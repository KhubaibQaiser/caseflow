import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useNavItems } from './use-nav-items';

const path = vi.hoisted(() => ({ current: '/contacts' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.current }));

describe('useNavItems', () => {
  it('marks the section the route is inside, sub-pages included', () => {
    path.current = '/contacts/123/edit';
    const { result } = renderHook(() => useNavItems());
    expect(result.current.map((i) => [i.href, i.current])).toEqual([
      ['/contacts', true],
      ['/pipeline', false],
    ]);
  });
});
