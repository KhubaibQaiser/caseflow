import { stickyTop } from '@/components/shell/page-header/page-header';
import { Skeleton } from '@/components/ui/skeleton';

import { FieldSkeleton } from '../../../components/form/field-skeleton';

const fieldset =
  'rounded-surface border-line bg-surface flex flex-col gap-3 border px-4 pb-4';

// Stands in for the real legend, one line of text-13. It sits over the top border, as the legend does.
const legend = <div className="text-13 -mt-px h-lh" />;

/**
 * Same footprint as the form, so nothing jumps when the contact arrives.
 * `header={false}` for the lazy form's placeholder: the real breadcrumb and heading are already above it.
 */
export function FormSkeleton({ header = true }: { header?: boolean }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading contact"
      className="flex flex-col gap-3.5"
    >
      {header && (
        <div className={`flex flex-col gap-1.5 ${stickyTop}`}>
          <div className="text-13 flex min-h-8.5 items-center max-md:h-lh max-md:min-h-0">
            <Skeleton className="h-3.5 w-56" />
          </div>
          <div className="flex h-7 items-center md:h-8">
            <Skeleton className="h-5 w-44" />
          </div>
        </div>
      )}
      <div className="flex max-w-3xl flex-col gap-3.5">
        <div className={fieldset}>
          {legend}
          <FieldSkeleton />
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
        </div>
        <div className={fieldset}>
          {legend}
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton tall />
        </div>
        <div className={fieldset}>
          {legend}
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <FieldSkeleton control="h-8.5 w-52" />
            <FieldSkeleton hint />
          </div>
        </div>
        <div className="flex h-8.5 justify-end gap-2">
          <Skeleton className="rounded-ctl h-8.5 w-17.75" />
          <Skeleton className="rounded-ctl h-8.5 w-27" />
        </div>
      </div>
    </div>
  );
}
