import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';

import { PermissionsProvider } from '@/lib/auth/permissions-context';
import type { ShellViewer } from '@/lib/auth/permissions-context';
import { ROLE_PERMISSIONS } from '@/lib/contracts/permissions';

export const ADMIN: ShellViewer = {
  displayName: 'Alex Morgan',
  role: 'admin',
  permissions: [...ROLE_PERMISSIONS.admin],
};
export const VIEWER: ShellViewer = {
  displayName: 'Sam Patel',
  role: 'viewer',
  permissions: [...ROLE_PERMISSIONS.viewer],
};

export function wrapper({
  searchParams = '',
  viewer = ADMIN,
  onUrlUpdate,
  rateLimitFactor,
}: {
  searchParams?: string;
  viewer?: ShellViewer;
  onUrlUpdate?: OnUrlUpdateFunction;
  rateLimitFactor?: number;
} = {}) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NuqsTestingAdapter
        searchParams={searchParams}
        onUrlUpdate={onUrlUpdate}
        rateLimitFactor={rateLimitFactor}
        hasMemory
      >
        <PermissionsProvider viewer={viewer}>{children}</PermissionsProvider>
      </NuqsTestingAdapter>
    );
  };
}
