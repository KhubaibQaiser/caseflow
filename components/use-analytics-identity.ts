'use client';

import { useEffect } from 'react';

import { identify, reset } from '@/lib/analytics/client';
import type { Role } from '@/lib/contracts/permissions';

/** Identifies the viewer by id and role. Resets when the shell goes away (sign-out). */
export function useAnalyticsIdentity(id: string, role: Role) {
  useEffect(() => {
    identify(id, role);
    return reset;
  }, [id, role]);
}
