import { useRef, useState } from 'react';

import { usePermission } from '@/lib/auth/permissions-context';
import type { ContactRow } from '@/lib/contracts/contact';
import type { Result } from '@/lib/contracts/result';
import { followUpView, formatDateShort } from '@/lib/dates/labels';

/** The follow-up's labels and tone, and a save that ignores a second pick while one is in flight. */
export function useFollowUpCard(
  contact: Pick<
    ContactRow,
    'status' | 'followUpOn' | 'urgency' | 'daysOverdue'
  >,
  today: string,
  onReschedule: (followUpOn: string | null) => Promise<Result<ContactRow>>,
) {
  const canWrite = usePermission('contacts.write');
  const [pending, setPending] = useState(false);
  const inflight = useRef(false);
  const { followUpOn } = contact;
  const view = followUpView(contact, today);
  const date = followUpOn ? formatDateShort(followUpOn, today) : null;
  const urgent = view.tone === 'overdue' || view.tone === 'today';
  // Closed rows keep their date but are never flagged, so say it is only history.
  const lead = followUpOn && followUpOn < today ? 'Was due' : 'Due';
  const pill = !followUpOn
    ? 'No follow-up set'
    : urgent
      ? view.text
      : `${lead} ${view.text}`;

  async function save(next: string | null) {
    if (inflight.current) return;
    inflight.current = true;
    setPending(true);
    try {
      await onReschedule(next);
    } finally {
      inflight.current = false;
      setPending(false);
    }
  }

  return { canWrite, pending, tone: view.tone, urgent, date, pill, save };
}
