import { Skeleton } from '@/components/ui/skeleton';

// Label row (one line of text-13), 6px gap, then the control: the same 61.5px the real Field takes.
export function FieldSkeleton({
  tall = false,
  hint = false,
  control,
}: {
  tall?: boolean;
  hint?: boolean;
  /** Replaces the full-width input block, e.g. the segmented control's 34px. */
  control?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-13 flex h-lh items-center">
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className={control ?? (tall ? 'h-18 w-full' : 'h-9 w-full')} />
      {tall && <Skeleton className="h-4.25 w-16" />}
      {hint && <Skeleton className="h-4 w-24" />}
    </div>
  );
}
