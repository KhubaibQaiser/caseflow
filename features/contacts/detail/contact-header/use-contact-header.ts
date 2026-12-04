import { usePermission } from '@/lib/auth/permissions-context';
import type { ContactRow } from '@/lib/contracts/contact';
import { formatEnquired, waitingLabel } from '@/lib/dates/labels';

/** Whether the viewer may edit, and the enquired and waiting labels (waiting is null once closed). */
export function useContactHeader(
  contact: Pick<ContactRow, 'status' | 'createdAt'>,
  today: string,
  tz: string,
) {
  const canWrite = usePermission('contacts.write');
  const { status, createdAt } = contact;
  const waiting = waitingLabel(createdAt, today, tz);
  return {
    canWrite,
    enquired: formatEnquired(createdAt, today, tz),
    waiting:
      status === 'closed' ? null : waiting === 'Today' ? 'today' : waiting,
  };
}
