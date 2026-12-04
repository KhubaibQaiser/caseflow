import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/form/date-picker/date-picker';
import { toast } from '@/components/ui/toaster';
import { toDateOnly } from '@/lib/dates/date-only';
import { formatDateShort } from '@/lib/dates/labels';

import { VIEWER_REASON } from './viewer-reason';

export function RescheduleDemo() {
  const today = toDateOnly(new Date());
  const [date, setDate] = useState<string | null>('2026-11-20');
  return (
    <>
      <span className="text-13 tnum text-ink">
        {date ? formatDateShort(date, today) : 'Not set'}
      </span>
      <DatePicker
        value={date}
        onChange={(next) => {
          setDate(next);
          toast.success(
            next
              ? `Follow-up set to ${formatDateShort(next, today)}`
              : 'Follow-up cleared',
          );
        }}
        min={today}
        label="Reschedule follow-up"
        trigger={
          <Button variant="ghost" size="sm">
            Reschedule
          </Button>
        }
      />
      <DatePicker
        value={date}
        onChange={() => {}}
        label="Reschedule follow-up"
        trigger={
          <Button variant="ghost" size="sm" disabledReason={VIEWER_REASON}>
            Reschedule
          </Button>
        }
      />
      <span className="text-ink-2 text-xs">Admin, then Viewer.</span>
    </>
  );
}
