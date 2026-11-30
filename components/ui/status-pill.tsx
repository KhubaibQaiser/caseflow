import { STATUS_LABEL, type Status } from '@/lib/contracts/enums';
import { cn } from '@/utils/cn';

import { pillBox } from './pill-styles';

const STATUS = {
  lead: 'border-lead-border text-lead-ink',
  active: 'bg-accent-soft text-accent',
  closed: 'bg-closed-bg text-ink-2',
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={cn(pillBox, STATUS[status])}>{STATUS_LABEL[status]}</span>
  );
}
