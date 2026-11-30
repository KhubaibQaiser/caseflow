import { Skeleton } from '@/components/ui/skeleton';

// Widths vary row to row so the skeleton reads as data, not a striped block.
const CELL = [
  ['w-28', 'w-36', 'w-24', 'w-32', 'w-20', 'w-30'],
  ['w-24', 'w-20', 'w-28'],
  ['w-12'],
  ['w-16', 'w-20'],
  ['w-24', 'w-20'],
  ['w-32', 'w-28', 'w-36'],
  ['w-16', 'w-20', 'w-12'],
  ['w-8'],
];

/** Just the <tr>s, for a table that already has its own header (the list, while filters load). */
export function TableSkeletonRows({ rows }: { rows: number }) {
  return Array.from({ length: rows }, (_, r) => (
    <tr key={r}>
      {CELL.map((widths, c) => (
        <td key={c} className="border-line-soft h-9 border-b px-2.5">
          <Skeleton className={widths[(r + c) % widths.length]} />
        </td>
      ))}
    </tr>
  ));
}
