'use client';

import { formatCount } from '@/utils/format-count';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, lazy, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import type { ContactRow } from '@/lib/contracts/contact';
import { STATUSES } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import type { ContactFacets } from '@/lib/contracts/facets';
import type { Filters } from '@/lib/contracts/filters';
import { toFilters } from '@/lib/contracts/list-query';
import {
  PIPELINE_SORT_PARAM,
  PIPELINE_SORTS,
  DEFAULT_PIPELINE_SORT,
} from '@/lib/contracts/pipeline-sort';
import type {
  PipelineSort,
  PipelineSorts,
} from '@/lib/contracts/pipeline-sort';
import type { Result } from '@/lib/contracts/result';
import { Headroom } from '@/components/shell/headroom';
import { useSessionExpired } from '@/components/use-session-expired';
import { usePermission } from '@/lib/auth/permissions-context';

import { useFiltersPanel } from '../contacts/filters/use-filters-panel';
import { Filtered, FirstRun } from '../contacts/list/empty-states';
import { BusyRegion } from '../contacts/list/busy-region';
import { Toolbar } from '../contacts/list/toolbar';
import { ListTransition, useListQuery } from '../contacts/url-state';
import { BoardDrag } from './board-drag';
import { DroppableColumn } from './droppable-column';
import { MobileTabs } from './mobile-tabs';
import { emptyReason } from './empty-reason';
import { hasMore } from './rows';
import type { ColumnData, Columns } from './rows';
import { useBoardMoves } from './use-board-moves';
import { useMoveKeepingFocus } from './use-move-keeping-focus';

// Same as the list: the panel's code waits for hover, focus or the first open.
const loadPanel = () => import('../contacts/filters/filters-panel');
const FiltersPanel = lazy(() =>
  loadPanel().then((m) => ({ default: m.FiltersPanel })),
);

export const VIEWER_REASON = "Viewers can't move contacts.";

type BoardProps = {
  columns: Columns;
  /** The filters these columns were loaded under; "Show 50 more" repeats them. */
  filters: Filters;
  /** Each column's sort, as the URL asks for it; the columns were loaded in these orders. */
  sorts: PipelineSorts;
  facets: ContactFacets;
  /** The page title row; on a phone it hides on scroll while the status tabs stay. */
  header?: ReactNode;
  /** The `filters_open` cookie, read on the server. */
  filtersOpen: boolean;
  onMove(id: string, to: Status): Promise<Result<ContactRow>>;
  onLoadMore(input: {
    status: Status;
    filters: Filters;
    sort: PipelineSort;
    page: number;
  }): Promise<Result<Pick<ColumnData, 'rows' | 'matching'>>>;
};

export function Board(props: BoardProps) {
  return (
    <ListTransition>
      <Results {...props} />
    </ListTransition>
  );
}

function Results({
  columns: initial,
  filters,
  sorts,
  facets,
  header,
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

  const showBoard = !none && matching > 0;

  return (
    <>
      {/* First on a phone, straight under the title; the toolbar's search and filters follow. */}
      <Headroom title={header} pin={showBoard}>
        {showBoard && (
          <MobileTabs
            columns={columns}
            value={tab}
            onChange={setTab}
            sorts={sorts}
            onSortChange={setSort}
          />
        )}
      </Headroom>
      {!none && (
        <Toolbar
          facets={facets}
          panel={panel}
          hideSort
          filtersButton={filtersButton}
          onFiltersIntent={() => void loadPanel()}
        />
      )}
      <p role="status" className="sr-only">
        {formatCount(matching)} {matching === 1 ? 'contact' : 'contacts'}
      </p>
      {none ? (
        <FirstRun />
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col gap-3">
          {matching === 0 ? (
            <Filtered />
          ) : (
            <BusyRegion busy={isPending}>
              <BoardDrag
                canMove={canMove}
                onMove={moveAndKeepFocus}
                className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 md:grid-cols-3"
              >
                {STATUSES.map((s) => (
                  <DroppableColumn
                    key={s}
                    status={s}
                    rows={columns[s].rows}
                    matching={columns[s].matching}
                    sort={sorts[s]}
                    reloading={
                      refiltered || (isPending && requested(s) !== sorts[s])
                    }
                    onSortChange={(sort) => setSort(s, sort)}
                    exhausted={!hasMore(columns[s])}
                    emptyReason={emptyReason(s, filters)}
                    onMove={moveAndKeepFocus}
                    disabledReason={canMove ? undefined : VIEWER_REASON}
                    className={s === tab ? undefined : 'max-md:hidden'}
                    onLoadMore={async () => {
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
                    }}
                  />
                ))}
              </BoardDrag>
            </BusyRegion>
          )}
          {panel.mounted && (
            <Suspense fallback={null}>
              <FiltersPanel
                open={panel.open}
                onOpenChange={panel.setOpen}
                facets={facets}
                hideStatus
                focusOnOpen={panel.focusOnOpen}
                returnFocusTo={filtersButton}
              />
            </Suspense>
          )}
        </div>
      )}
    </>
  );
}
