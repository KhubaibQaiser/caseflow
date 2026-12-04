'use client';

import { formatCount } from '@/utils/format-count';
import { Suspense, lazy } from 'react';

import { STATUSES } from '@/lib/contracts/enums';
import { Headroom } from '@/components/shell/headroom/headroom';

import { Filtered } from '../../contacts/list/filtered/filtered';
import { FirstRun } from '../../contacts/list/first-run';
import { BusyRegion } from '../../contacts/list/busy-region';
import { Toolbar } from '../../contacts/list/toolbar/toolbar';
import { BoardDrag } from '../board-drag/board-drag';
import type { BoardProps } from './board-props';
import { DroppableColumn } from '../column/droppable-column';
import { MobileTabs } from './mobile-tabs';
import { emptyReason } from './empty-reason';
import { hasMore } from '../rows';
import { useBoardResults } from './use-board-results';

// Same as the list: the panel's code waits for hover, focus or the first open.
const loadPanel = () => import('../../contacts/filters/filters-panel');
const FiltersPanel = lazy(() =>
  loadPanel().then((m) => ({ default: m.FiltersPanel })),
);

const VIEWER_REASON = "Viewers can't move contacts.";

export function BoardResults(props: BoardProps) {
  const { sorts, facets, header, filters } = props;
  const {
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
    showBoard,
    reloading,
    loadMore,
  } = useBoardResults(props);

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
                    reloading={reloading(s)}
                    onSortChange={(sort) => setSort(s, sort)}
                    exhausted={!hasMore(columns[s])}
                    emptyReason={emptyReason(s, filters)}
                    onMove={moveAndKeepFocus}
                    disabledReason={canMove ? undefined : VIEWER_REASON}
                    className={s === tab ? undefined : 'max-md:hidden'}
                    onLoadMore={() => loadMore(s)}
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
