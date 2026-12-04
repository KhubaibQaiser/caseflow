'use client';

import ListFilter from 'lucide-react/icons/list-filter';
import Search from 'lucide-react/icons/search';
import X from 'lucide-react/icons/x';
import { Suspense, lazy } from 'react';
import type { RefObject } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/form/input';
import type { ContactFacets } from '@/lib/contracts/facets';
import { countActiveFilterGroups, toFilters } from '@/lib/contracts/list-query';

import type { FiltersPanelState } from '../../filters/use-filters-panel';
import { FilterChips } from './filter-chips';
import { QuickViews } from '../quick-views/quick-views';
import { sortLabel } from '../columns';
import { SortButton } from './sort-button';
import { useToolbarSearch } from './use-toolbar-search';

// Radix menu + floating-ui (~25 kB gzipped) aren't needed for first paint, and only on mobile.
const SortMenu = lazy(() =>
  import('./sort-menu').then((m) => ({ default: m.SortMenu })),
);

export const SEARCH_ID = 'contacts-search';

export function Toolbar({
  facets,
  panel,
  filtersButton,
  onFiltersIntent,
  hideSort = false,
}: {
  /** Omitted on the error screen, where the counts are unknown. */
  facets?: ContactFacets;
  /** Omitted on the error screen: the panel needs the facets that failed to load. */
  panel?: FiltersPanelState;
  filtersButton: RefObject<HTMLButtonElement | null>;
  /** Hover or focus on the Filters button: start loading the panel's code. */
  onFiltersIntent?: () => void;
  /** The board is always in urgency order, so a sort control would do nothing there. */
  hideSort?: boolean;
}) {
  const { query, text, searchBox, onChange, onKeyDown, clear } =
    useToolbarSearch();
  const applied = countActiveFilterGroups(toFilters(query));

  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center md:gap-2">
      <div role="search" className="relative w-full md:w-80">
        <label htmlFor={SEARCH_ID} className="sr-only">
          Search contacts
        </label>
        <Search
          aria-hidden
          className="text-ink-2 pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
        />
        <Input
          ref={searchBox}
          id={SEARCH_ID}
          type="search"
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          placeholder="Search name, email, phone…"
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
          className={`h-10 pl-8 md:h-8.5 [&::-webkit-search-cancel-button]:appearance-none ${text ? 'pr-9' : 'pr-2.5'}`}
        />
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clear}
            className="text-ink-2 hover:bg-track hover:text-ink absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full transition-colors duration-150"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          ref={filtersButton}
          variant="ghost"
          aria-expanded={panel?.open ?? false}
          disabledReason={panel ? undefined : 'Filters load with the list.'}
          aria-controls={panel?.open ? 'filters-panel' : undefined}
          onPointerEnter={onFiltersIntent}
          onFocus={onFiltersIntent}
          onClick={() => panel?.setOpen(!panel.open)}
          className="max-md:h-9 max-md:flex-1"
        >
          <ListFilter aria-hidden className="size-4" />
          {/* One flex item, so the name reads "Filters 2 applied" and starts with the visible word (WCAG 2.5.3). */}
          <span>
            Filters
            {applied > 0 && (
              <>
                {' '}
                <span className="sr-only">{applied} applied</span>
              </>
            )}
          </span>
          {applied > 0 && (
            <span
              aria-hidden
              className="bg-accent text-on-accent rounded-pill tnum px-1.75 text-xs leading-4.5"
            >
              {applied}
            </span>
          )}
        </Button>
        {!hideSort && (
          <Suspense
            fallback={
              <SortButton
                label={sortLabel(query.sort, query.dir)}
                className="h-9 flex-1 md:hidden"
              />
            }
          >
            <SortMenu className="h-9 flex-1 md:hidden" />
          </Suspense>
        )}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
        <QuickViews counts={facets?.quickViews} />
      </div>
      <FilterChips fallbackFocus={filtersButton} />
    </div>
  );
}
