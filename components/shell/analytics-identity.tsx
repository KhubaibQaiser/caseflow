'use client';

import { useAnalyticsIdentity } from '@/components/use-analytics-identity';
import type { Role } from '@/lib/contracts/permissions';

/** Renders nothing; tells analytics who the signed-in viewer is while the shell is mounted. */
export function AnalyticsIdentity({ id, role }: { id: string; role: Role }) {
  useAnalyticsIdentity(id, role);
  return null;
}
