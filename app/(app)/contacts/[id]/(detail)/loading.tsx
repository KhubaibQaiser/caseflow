import { stickyTop } from '@/components/shell/page-header';
import { Skeleton } from '@/components/ui/skeleton';

const panel =
  'border-line bg-surface rounded-surface overflow-hidden border px-4 py-3.5';

// One line of text-13, as tall as the real heading and rows, so the page lands without a jump.
function Line({ bar, className = '' }: { bar: string; className?: string }) {
  return (
    <div className={`text-13 flex h-lh items-center ${className}`}>
      <Skeleton className={bar} />
    </div>
  );
}

function Rows({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {widths.map((w, i) => (
        <Line key={i} bar={w} />
      ))}
    </div>
  );
}

/** The header, three panels and the timeline, at the sizes they land at. */
export default function ContactLoading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3.5">
      <span className="sr-only" role="status">
        Loading contact
      </span>
      <div className={`flex items-center max-md:h-6 md:min-h-13 ${stickyTop}`}>
        <Skeleton className="h-3 w-40" />
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-7 w-56 md:h-8" />
          {/* Two wrapped lines of meta on a phone, one row from md. */}
          <div className="flex flex-col gap-1">
            <Skeleton className="h-5.5 w-72 max-w-full" />
            <div className="text-13 h-lh md:hidden" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="rounded-ctl h-8.5 w-28 max-md:h-11 max-md:flex-1" />
          <Skeleton className="rounded-ctl h-8.5 w-20 max-md:h-11" />
        </div>
      </div>
      <div className="grid items-start gap-3.5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <section className={panel}>
            <Line bar="h-3 w-20" className="mb-2.5" />
            <div className="flex h-7.5 items-center gap-3">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="w-28" />
              <Skeleton className="rounded-ctl ml-auto h-7.5 w-24" />
            </div>
          </section>
          <section className={panel}>
            <Line bar="h-3 w-16" className="mb-2.5" />
            <div className="flex flex-col gap-2">
              <Rows widths={['w-3/5', 'w-2/5', 'w-1/3', 'w-1/2']} />
              {/* The summary has looser leading, and wraps to a second line on a phone. */}
              <div className="leading-relaxed">
                <Line bar="w-4/5" />
                <Line bar="w-1/2" className="md:hidden" />
              </div>
            </div>
          </section>
          <section className={`${panel} h-109 md:h-102.25`}>
            <Line bar="h-3 w-14" className="mb-2.5" />
            <Skeleton className="rounded-ctl h-20.5 w-full" />
            <Skeleton className="rounded-ctl mt-2 mb-3 ml-auto h-7.5 w-24" />
            <Rows widths={['w-4/5', 'w-3/5', 'w-2/3']} />
          </section>
        </div>
        <section className={`${panel} h-23.75`}>
          <Line bar="h-3 w-16" className="mb-2.5" />
          <Rows widths={['w-4/5', 'w-3/5', 'w-2/3', 'w-1/2']} />
        </section>
      </div>
    </div>
  );
}
