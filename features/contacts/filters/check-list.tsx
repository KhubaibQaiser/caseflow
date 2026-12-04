'use client';

import { Checkbox } from '@/components/form/choice/checkbox';

import type { FilterDraft, FilterDraftState } from './use-filter-draft';
import { useCheckList } from './use-check-list';
import type { CheckKey } from './use-check-list';

export function CheckList<K extends CheckKey>({
  draft,
  field,
  values,
  labels,
  counts,
}: {
  draft: FilterDraftState;
  field: K;
  values: readonly NonNullable<FilterDraft[K]>[number][];
  labels: Record<string, string>;
  counts: Record<string, number>;
}) {
  const { isChecked, change } = useCheckList(draft, field, values);
  return values.map((value) => (
    <Checkbox
      key={value}
      label={labels[value]!}
      count={counts[value]}
      checked={isChecked(value)}
      onChange={(e) => change(value, e.target.checked)}
    />
  ));
}
