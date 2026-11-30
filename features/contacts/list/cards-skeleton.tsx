import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/cn';

/** Below 768px: the same 72px cards as ContactCards, so the skeleton and the list are the same height. */
export function CardsSkeleton({
  rows,
  className,
}: {
  rows: number;
  className?: string;
}) {
  return (
    <ul
      className={cn(
        'border-line bg-surface rounded-surface divide-line-soft m-0 list-none divide-y overflow-hidden border p-0',
        className,
      )}
    >
      {Array.from({ length: rows }, (_, i) => (
        <li
          key={i}
          className="grid-cols-fluid-auto grid h-18 items-center gap-x-3 gap-y-0.75 px-3 py-2.5"
        >
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-5 w-16" />
          <Skeleton className="col-span-2 h-4 w-3/5" />
        </li>
      ))}
    </ul>
  );
}
