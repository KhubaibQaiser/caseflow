'use client';

import { useRef } from 'react';

import { useDelayedFlag } from '@/components/use-delayed-flag';
import { serializeListQuery } from '@/lib/contracts/list-query';

import { useFiltersPanel } from '../../filters/use-filters-panel';
import { useListQuery } from '../../use-list-query';
import { nextSort } from '../columns';
import type { SortKey } from '../columns';
import type { ListRow } from '../list-rows';

/** A screenful: a longer skeleton would only scroll. */
const SKELETON_ROWS = 12;

/** The list's URL state, the filters panel and the delayed skeleton, for one page of rows. */
export function useResults({
  rows,
  page,
  pageSize,
  filtersOpen,
}: {
  rows: ListRow[];
  page: number;
  pageSize: number;
  filtersOpen: boolean;
}) {
  const [query, setQuery, isPending] = useListQuery();
  const filtersButton = useRef<HTMLButtonElement>(null);
  const panel = useFiltersPanel(filtersOpen, filtersButton);
  // Skeleton rows stand in for the old ones, but only once the wait is long enough to notice.
  const skeleton = useDelayedFlag(isPending);
  return {
    query,
    isPending,
    filtersButton,
    panel,
    offset: (page - 1) * pageSize,
    skeleton,
    skeletonRows: Math.min(rows.length, SKELETON_ROWS),
    scrollKey: serializeListQuery({ ...query, page: null }),
    onSort: (key: SortKey) => setQuery(nextSort(query, key)),
  };
}
