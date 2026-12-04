'use client';

import { useTable } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useRef } from 'react';

import { SORT_OPTIONS } from '../columns';
import type { SortDir, SortKey } from '../columns';
import type { ListRow } from '../list-rows';
import { SORT_BY_COLUMN, columns, features } from './table-columns';

const ROW_HEIGHT = 36;

/** The sorted table model, its virtualised window of rows, and the scroll-to-top when the list changes. */
export function useContactsTable({
  rows,
  sort,
  dir,
  scrollKey,
}: {
  rows: ListRow[];
  sort: SortKey;
  dir: SortDir;
  scrollKey?: string;
}) {
  const sortedColumn = Object.keys(SORT_BY_COLUMN).find(
    (id) => SORT_BY_COLUMN[id] === sort,
  );
  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (r) => r.id,
    manualSorting: true,
    state: {
      sorting: sortedColumn ? [{ id: sortedColumn, desc: dir === 'desc' }] : [],
    },
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastKey = useRef(scrollKey);
  // Only a different list moves the reader; a refresh of the same one keeps their place.
  useEffect(() => {
    if (lastKey.current === scrollKey) return;
    lastKey.current = scrollKey;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [scrollKey]);
  const tableRows = table.getRowModel().rows;
  // eslint-disable-next-line react-hooks/incompatible-library -- no React Compiler here; the virtualizer is meant to re-render.
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    // The server renders the first screenful so rows paint before hydration.
    initialRect: { width: 1200, height: 900 },
  });
  const items = virtualizer.getVirtualItems();
  return {
    table,
    scrollRef,
    tableRows,
    items,
    before: items[0]?.start ?? 0,
    after: virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0),
    label: SORT_OPTIONS.find((o) => o.key === sort),
  };
}
