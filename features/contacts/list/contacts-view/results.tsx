'use client';

import { formatCount } from '@/utils/format-count';
import { Suspense, lazy } from 'react';
import type { ReactNode } from 'react';

import { Headroom } from '@/components/shell/headroom/headroom';

import type { ContactFacets } from '@/lib/contracts/facets';

import { BusyRegion } from '../busy-region';
import { CardsSkeleton } from '../cards-skeleton';
import { ContactCards } from '../contact-cards/contact-cards';
import { ContactsTable } from '../contacts-table/contacts-table';
import { Filtered } from '../filtered/filtered';
import { FirstRun } from '../first-run';
import type { ListRow } from '../list-rows';
import { MobileFooter } from '../mobile-footer/mobile-footer';
import { Pagination } from '../pagination/pagination';
import { Toolbar } from '../toolbar/toolbar';
import { useResults } from './use-results';

// The panel (calendar, date helpers) stays out of first load; it is fetched on hover, focus or first open.
const loadPanel = () => import('../../filters/filters-panel');
const FiltersPanel = lazy(() =>
  loadPanel().then((m) => ({ default: m.FiltersPanel })),
);

export type ContactsViewProps = {
  rows: ListRow[];
  total: number;
  matching: number;
  facets: ContactFacets;
  /** The page these rows are (already clamped on the server). */
  page: number;
  pageSize: number;
  /** The `filters_open` cookie, read on the server. */
  filtersOpen: boolean;
  /** The page title row; on a phone it hides with the toolbar as the page scrolls. */
  header?: ReactNode;
};

export function Results({
  rows,
  total,
  matching,
  facets,
  page,
  pageSize,
  filtersOpen,
  header,
}: ContactsViewProps) {
  const {
    query,
    isPending,
    filtersButton,
    panel,
    offset,
    skeleton,
    skeletonRows,
    scrollKey,
    onSort,
  } = useResults({ rows, page, pageSize, filtersOpen });
  return (
    <>
      {/* With no contacts at all there is nothing to search or filter. */}
      <Headroom title={header}>
        {total > 0 && (
          <Toolbar
            facets={facets}
            panel={panel}
            filtersButton={filtersButton}
            onFiltersIntent={() => void loadPanel()}
          />
        )}
      </Headroom>
      <p role="status" className="sr-only">
        {formatCount(matching)} {matching === 1 ? 'contact' : 'contacts'}
      </p>
      {total === 0 ? (
        <FirstRun />
      ) : (
        // The panel is fixed over the page, so the table never reflows.
        <div className="relative flex min-h-0 flex-1 flex-col gap-3">
          {matching === 0 ? (
            <div data-empty>
              <Filtered />
            </div>
          ) : (
            <>
              <BusyRegion busy={isPending}>
                <ContactsTable
                  className="hidden flex-1 md:block"
                  rows={rows}
                  matching={matching}
                  offset={offset}
                  skeletonRows={skeleton ? skeletonRows : undefined}
                  sort={query.sort}
                  dir={query.dir}
                  onSort={onSort}
                  scrollKey={scrollKey}
                />
                {skeleton ? (
                  <CardsSkeleton rows={skeletonRows} className="md:hidden" />
                ) : (
                  <ContactCards
                    className="md:hidden"
                    rows={rows}
                    offset={offset}
                    matching={matching}
                  />
                )}
              </BusyRegion>
              <Pagination
                page={query.page}
                pageSize={query.size}
                matching={matching}
              />
              <MobileFooter
                page={query.page}
                pageSize={query.size}
                matching={matching}
              />
            </>
          )}
          {panel.mounted && (
            <Suspense fallback={null}>
              <FiltersPanel
                open={panel.open}
                onOpenChange={panel.setOpen}
                facets={facets}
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
