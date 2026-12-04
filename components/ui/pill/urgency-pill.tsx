import type { FollowUpTone } from '@/lib/dates/labels';

import { pillBox, pillText } from './pill-styles';

// Warm colours are reserved for urgency; everything else reads as plain text.
const TONE: Record<FollowUpTone, string> = {
  overdue: `${pillBox} bg-overdue-bg text-overdue`,
  today: `${pillBox} bg-today-bg text-today`,
  later: `${pillText} text-ink-2`,
  none: `${pillText} text-ink-2`,
  muted: `${pillText} text-ink-2`,
};

export function UrgencyPill({
  tone,
  text,
}: {
  tone: FollowUpTone;
  text: string;
}) {
  return <span className={`tnum ${TONE[tone]}`}>{text}</span>;
}
