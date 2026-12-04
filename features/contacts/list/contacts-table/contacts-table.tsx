'use client';

import ArrowDown from 'lucide-react/icons/arrow-down';
import ArrowUp from 'lucide-react/icons/arrow-up';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import type { SortDir, SortKey } from '../columns';
import type { ListRow } from '../list-rows';
import { SORT_BY_COLUMN, WIDTH, columns } from './table-columns';
import { TableSkeletonRows } from '../table-skeleton/table-skeleton-rows';
import { useContactsTable } from './use-contacts-table';

// Waiting shows days, which run opposite to the created date it sorts by.
function shownDirection(key: SortKey, dir: SortDir) {
  const asc = key === 'waiting' ? dir === 'desc' : dir === 'asc';
  return asc ? 'ascending' : 'descending';
}

// The first column stays put while 1024–1279px scrolls sideways.
const pinned = 'sticky left-0 z-1 border-r border-r-line';

type ContactsTableProps = {
  rows: ListRow[];
  /** Rows across every page, for aria-rowcount. */
  matching: number;
  /** Rows before this page, for aria-rowindex. */
  offset: number;
  sort: SortKey;
  dir: SortDir;
  onSort(key: SortKey): void;
  /** Changes when the sort or filters change; the table then scrolls back to the top. */
  scrollKey?: string;
  /** Shows this many skeleton rows under the header in place of the rows (filters are loading). */
  skeletonRows?: number;
  className?: string;
};

export function ContactsTable({
  rows,
  matching,
  offset,
  sort,
  dir,
  onSort,
  scrollKey,
  skeletonRows,
  className,
}: ContactsTableProps) {
  const { table, scrollRef, tableRows, items, before, after, label } =
    useContactsTable({ rows, sort, dir, scrollKey });
  const spacer = (height: number): ReactNode =>
    height > 0 && (
      <tr aria-hidden style={{ height }}>
        <td colSpan={columns.length} />
      </tr>
    );

  return (
    <div
      ref={scrollRef}
      data-results-scroll
      className={cn(
        'border-line bg-surface rounded-surface min-h-0 overflow-auto overscroll-contain border',
        className,
      )}
    >
      <table
        aria-rowcount={matching + 1}
        className="text-13 text-ink tnum w-full min-w-281 table-fixed border-separate border-spacing-0"
      >
        <caption
          tabIndex={-1}
          data-results-focus
          className="sr-only outline-none"
        >
          Contacts
          {label &&
            `, sorted by ${label.label}, ${dir === 'asc' ? label.asc : label.desc}`}
        </caption>
        <colgroup>
          {columns.map((c) => (
            <col key={c.id} style={{ width: WIDTH[c.id!] }} />
          ))}
        </colgroup>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} aria-rowindex={1}>
              {group.headers.map((header) => {
                const key = SORT_BY_COLUMN[header.column.id];
                const sorted = header.column.getIsSorted();
                const shown = key && sorted ? shownDirection(key, dir) : null;
                const Arrow = shown === 'descending' ? ArrowDown : ArrowUp;
                const text = header.column.columnDef.header as string;
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={shown ?? undefined}
                    className={cn(
                      'border-line bg-panel text-ink-2 sticky top-0 z-2 h-8.5 border-b px-2.5 text-left text-xs font-semibold whitespace-nowrap',
                      header.column.id === 'name' && `${pinned} z-3`,
                      shown && 'text-ink',
                    )}
                  >
                    {key ? (
                      <button
                        type="button"
                        onClick={() => onSort(key)}
                        className="hover:text-ink rounded-ctl -mx-1 inline-flex min-h-6 cursor-pointer items-center gap-1 px-1 font-semibold"
                      >
                        {text}
                        {shown && (
                          <Arrow aria-hidden className="text-accent size-3.5" />
                        )}
                      </button>
                    ) : (
                      text
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {skeletonRows !== undefined && (
            <TableSkeletonRows rows={skeletonRows} />
          )}
          {skeletonRows === undefined && spacer(before)}
          {skeletonRows === undefined &&
            items.map((item) => {
              const r = tableRows[item.index];
              if (!r) return null;
              return (
                <tr
                  key={r.id}
                  aria-rowindex={offset + item.index + 2}
                  className="group"
                >
                  {r.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(
                        'border-line-soft bg-surface group-hover:bg-panel h-9 truncate border-b px-2.5',
                        cell.column.id === 'name' && pinned,
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              );
            })}
          {skeletonRows === undefined && spacer(after)}
        </tbody>
      </table>
    </div>
  );
}
