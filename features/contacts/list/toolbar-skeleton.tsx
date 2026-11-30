import { Skeleton } from '@/components/ui/skeleton';

export { HeaderSkeleton } from './header-skeleton';

/** Search, button and filters pill, at the toolbar's own sizes so nothing shifts when it lands. */
export function ToolbarSkeleton() {
  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:gap-2">
      <Skeleton className="rounded-ctl h-10 w-full md:h-8.5 md:w-80" />
      <Skeleton className="rounded-ctl h-9 w-full md:h-8.5 md:w-24" />
      <Skeleton className="h-8.5 w-64 rounded-lg" />
    </div>
  );
}
