import { useState } from 'react';

import { toast } from '@/components/ui/toaster';
import type { ContactDetail, ContactRow } from '@/lib/contracts/contact';
import { STATUS_LABEL, type Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';
import { formatDateShort } from '@/lib/dates/labels';

import { attemptWrite, useReportFailure } from '../action-result';

/** The contact with the latest move or reschedule applied, and the two writes that produce it. */
export function useContactDetail(
  contact: ContactDetail,
  today: string,
  onMove: (to: Status) => Promise<Result<ContactRow>>,
  onReschedule: (followUpOn: string | null) => Promise<Result<ContactRow>>,
) {
  const report = useReportFailure();
  // Valid only while the server copy it was derived from is still the one rendered.
  const [saved, setSaved] = useState<{ from: string; row: ContactRow } | null>(
    null,
  );
  const live: ContactDetail = {
    ...contact,
    ...(saved?.from === contact.updatedAt ? saved.row : null),
  };

  async function move(to: Status): Promise<Result<ContactRow>> {
    const r = await attemptWrite(() => onMove(to), 'move this contact');
    if (r.ok) {
      setSaved({ from: contact.updatedAt, row: r.data });
      toast.success(`${contact.fullName} moved to ${STATUS_LABEL[to]}.`);
    } else report(r.error, 'move contacts', () => void move(to));
    return r;
  }

  async function reschedule(next: string | null): Promise<Result<ContactRow>> {
    const r = await attemptWrite(
      () => onReschedule(next),
      'save the follow-up',
    );
    if (r.ok) {
      setSaved({ from: contact.updatedAt, row: r.data });
      toast.success(
        next
          ? `Follow-up set to ${formatDateShort(next, today)}.`
          : 'Follow-up cleared.',
      );
    } else
      report(r.error, 'reschedule follow-ups', () => void reschedule(next));
    return r;
  }

  return { live, move, reschedule };
}
