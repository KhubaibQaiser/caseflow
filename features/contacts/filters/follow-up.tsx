import { formatCount } from '@/utils/format-count';
import { cn } from '@/utils/cn';

import { optionMark, optionRow } from '@/components/form/choice/checkbox';
import { FOLLOW_UP_LABEL } from '@/lib/contracts/enums';
import type { ContactFacets } from '@/lib/contracts/facets';

import { DateRange } from './date-range';
import { MESSAGES } from './filter-messages';
import type { FilterDraft, FilterDraftState } from './use-filter-draft';

const PRESETS = ['overdue', 'dueToday', 'next7Days', 'none'] as const;

export function FollowUp({
  draft: d,
  counts,
}: {
  draft: FilterDraftState;
  counts: ContactFacets['facets']['followUp'];
}) {
  const radio = (value: FilterDraft['fu'], label: string, count?: number) => (
    <label
      key={label}
      className={cn(
        optionRow,
        count === 0 && 'text-ink-2 has-checked:text-ink',
      )}
    >
      <input
        type="radio"
        name="filters-follow-up"
        checked={d.draft.fu === value}
        onChange={() => d.set({ fu: value })}
        className={`${optionMark} size-4 rounded-full checked:border-5`}
      />
      {label}{' '}
      {count !== undefined && (
        <span className="tnum text-ink-2 ml-auto">{formatCount(count)}</span>
      )}
    </label>
  );
  return (
    <>
      {radio(null, 'Any')}
      {PRESETS.map((p) =>
        radio(
          p,
          p === 'none' ? 'No follow-up set' : FOLLOW_UP_LABEL[p],
          counts[p],
        ),
      )}
      {radio('custom', 'Custom range…')}
      {d.draft.fu === 'custom' && (
        <div className="mt-1 ml-6">
          <DateRange
            idPrefix="filters-follow-up"
            from={d.draft.fuFrom}
            to={d.draft.fuTo}
            error={d.errors.fu === 'reversed' ? MESSAGES.reversed : undefined}
            onFrom={(fuFrom) => d.set({ fuFrom })}
            onTo={(fuTo) => d.set({ fuTo })}
          />
        </div>
      )}
    </>
  );
}
