import { formatCount } from '@/utils/format-count';
import type { ComponentProps } from 'react';
import Check from 'lucide-react/icons/check';

import { cn } from '@/utils/cn';

type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
  count?: number;
};

export const optionRow =
  'flex min-h-7 cursor-pointer items-center gap-2 text-13 text-ink has-disabled:cursor-not-allowed has-disabled:opacity-45';

export const optionMark =
  'shrink-0 cursor-inherit appearance-none border-2 border-control-border bg-surface transition-colors duration-150 checked:border-accent group-aria-invalid:not-checked:border-overdue';

/** Native checkbox; the whole row is the click target. */
export function Checkbox({ label, count, className, ...props }: CheckboxProps) {
  return (
    // A zero count mutes the row (still selectable; ink-2 keeps 4.5:1, and the 0 is written out).
    <label
      className={cn(
        optionRow,
        count === 0 && 'text-ink-2 has-checked:text-ink',
      )}
    >
      <span className="relative grid size-4 shrink-0 place-items-center">
        <input
          type="checkbox"
          className={cn(
            optionMark,
            'peer checked:bg-accent forced-colors:checked:border-forced-selected forced-colors:checked:bg-forced-selected size-4 rounded-sm forced-colors:checked:forced-color-adjust-none',
            className,
          )}
          {...props}
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="text-on-accent forced-colors:text-forced-on-selected pointer-events-none absolute hidden size-3 peer-checked:block forced-colors:forced-color-adjust-none"
        />
      </span>
      {label}{' '}
      {count !== undefined && (
        <span className="tnum text-ink-2 ml-auto">{formatCount(count)}</span>
      )}
    </label>
  );
}
