'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import { useSessionExpired } from '@/components/use-session-expired';
import { usePermission } from '@/lib/auth/permissions-context';
import { STATUSES } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import { toFilters } from '@/lib/contracts/list-query';
import {
  PIPELINE_SORT_PARAM,
  PIPELINE_SORTS,
  DEFAULT_PIPELINE_SORT,
} from '@/lib/contracts/pipeline-sort';
import type { PipelineSort } from '@/lib/contracts/pipeline-sort';

import { useFiltersPanel } from '../../contacts/filters/use-filters-panel';
import { useListQuery } from '../../contacts/use-list-query';
import type { BoardProps } from './board-props';
import { useBoardMoves } from './use-board-moves';
import { useMoveKeepingFocus } from './use-move-keeping-focus';

/** The board's state: columns and moves, the mobile tab, per-column sorts, the filters panel and "Show 50 more". */
export function useBoardResults({
  columns: initial,
  filters,
  sorts,
  facets,
  filtersOpen,
  onMove,
  onLoadMore,
}: BoardProps) {
  const pathname = usePathname();
  const search = useSearchParams()?.toString();
  const [query, setQuery, isPending] = useListQuery();
  const filtersButton = useRef<HTMLButtonElement>(null);
  const panel = useFiltersPanel(filtersOpen, filtersButton);
  const canMove = usePermission('contacts.write');
  const [tab, setTab] = useState<Status>('lead');

  const signInAgain = useSessionExpired();
  // The filters ride along, so signing in again lands on the same view.
  const expire = () => signInAgain(pathname + (search ? `?${search}` : ''));
  const { columns, move, append } = useBoardMoves(
    initial,
    onMove,
    expire,
    sorts,
  );
  // One URL param per column; urgency is the default and leaves the URL.
  const setSort = (s: Status, sort: PipelineSort) =>
    void setQuery({
      [PIPELINE_SORT_PARAM[s]]: sort === DEFAULT_PIPELINE_SORT ? null : sort,
    });

  const moveAndKeepFocus = useMoveKeepingFocus(columns, move);

  const matching = STATUSES.reduce((n, s) => n + columns[s].matching, 0);
  const none = facets.total === 0;
  // Filters change every column; a sort change only its own.
  const refiltered =
    isPending && JSON.stringify(toFilters(query)) !== JSON.stringify(filters);
  // Not parsePipelineSorts: its zod schema would add ~30 kB to this route.
  const requested = (s: Status): PipelineSort => {
    const v = query[PIPELINE_SORT_PARAM[s]];
    return PIPELINE_SORTS.find((x) => x === v) ?? DEFAULT_PIPELINE_SORT;
  };

  async function loadMore(s: Status) {
    const sort = sorts[s];
    const r = await onLoadMore({
      status: s,
      filters,
      sort,
      page: columns[s].pages,
    });
    if (r.ok) append(s, r.data.rows, r.data.matching, sort);
    else if (r.error.code === 'unauthorized') expire();
    return r.ok;
  }

  return {
    columns,
    tab,
    setTab,
    setSort,
    moveAndKeepFocus,
    canMove,
    panel,
    filtersButton,
    isPending,
    matching,
    none,
    showBoard: !none && matching > 0,
    reloading: (s: Status) =>
      refiltered || (isPending && requested(s) !== sorts[s]),
    loadMore,
  };
}
