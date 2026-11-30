import { useViewer } from '@/lib/auth/permissions-context';
import { ROLE_LABEL } from '@/lib/contracts/permissions';

/** The signed-in viewer as the account UI shows it: name, role and the role's labels. */
export function useAccountViewer() {
  const { displayName, role } = useViewer();
  const isViewer = role === 'viewer';
  const roleLabel = ROLE_LABEL[role];
  return {
    displayName,
    isViewer,
    roleLabel,
    roleLine: `${roleLabel}${isViewer ? ' · read-only' : ''}`,
  };
}
