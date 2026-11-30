import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/cn';

import { COLUMN_WIDTH } from './columns';
import { TableSkeletonRows } from './table-skeleton-rows';

export { CardsSkeleton } from './cards-skeleton';
export { TableSkeletonRows };

const COLUMNS = Object.values(COLUMN_WIDTH);
// Widths vary row to row so the skeleton reads as data, not a striped block.
const HEADER = ['w-10', 'w-12', 'w-10', 'w-14', 'w-10', 'w-10', 'w-12', 'w-12'];

/** The table's header row and rows, cell for cell: the same fixed columns, 34px header and 36px rows as ContactsTable. */
export function TableSkeleton({
  rows,
  className,
}: {
  rows: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'border-line bg-surface rounded-surface min-h-0 overflow-hidden border',
        className,
      )}
    >
      <table className="w-full min-w-281 table-fixed border-separate border-spacing-0">
        <colgroup>
          {COLUMNS.map((width, i) => (
            <col key={i} style={{ width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {HEADER.map((w, i) => (
              <th
                key={i}
                className="border-line bg-panel h-8.5 border-b px-2.5 text-left"
              >
                <Skeleton className={cn('h-2', w)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <TableSkeletonRows rows={rows} />
        </tbody>
      </table>
    </div>
  );
}
