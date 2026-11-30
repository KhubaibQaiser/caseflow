import { Skeleton } from '@/components/ui/skeleton';

// One line of text-13, as tall as the real heading and rows, so the page lands without a jump.
export function SkeletonLine({
  bar,
  className = '',
}: {
  bar: string;
  className?: string;
}) {
  return (
    <div className={`text-13 flex h-lh items-center ${className}`}>
      <Skeleton className={bar} />
    </div>
  );
}
