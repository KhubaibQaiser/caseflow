import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useAccountViewer } from './use-account-viewer';

const viewer = vi.hoisted(() => ({
  current: { displayName: 'Ada', role: 'admin' },
}));
vi.mock('@/lib/auth/permissions-context', () => ({
  useViewer: () => viewer.current,
}));

describe('useAccountViewer', () => {
  it('labels a viewer as read-only', () => {
    viewer.current = { displayName: 'Vic', role: 'viewer' };
    const { result } = renderHook(() => useAccountViewer());
    expect(result.current.isViewer).toBe(true);
    expect(result.current.roleLine).toBe('Viewer · read-only');
  });

  it('shows the plain role label for an admin', () => {
    viewer.current = { displayName: 'Ada', role: 'admin' };
    const { result } = renderHook(() => useAccountViewer());
    expect(result.current.isViewer).toBe(false);
    expect(result.current.roleLine).toBe('Admin');
  });
});
