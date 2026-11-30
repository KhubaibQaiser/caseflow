'use client';

import type { FilterDraft, FilterDraftState } from './use-filter-draft';

export type CheckKey = 'status' | 'matter' | 'source';

/** Checked state and change handler for one multi-select key of the draft. */
export function useCheckList<K extends CheckKey>(
  d: FilterDraftState,
  key: K,
  values: readonly NonNullable<FilterDraft[K]>[number][],
) {
  const isChecked = (value: string) =>
    (d.draft[key] as readonly string[] | null)?.includes(value) ?? false;
  const change = (value: string, checked: boolean) => {
    const now = new Set(d.draft[key] as readonly string[] | null);
    if (checked) now.add(value);
    else now.delete(value);
    // Keep list order stable (lead, active, closed), not click order.
    d.set({
      [key]: values.filter((v) => now.has(v)),
    } as Partial<FilterDraft>);
  };
  return { isChecked, change };
}
