'use client';

import { formatCount } from '@/utils/format-count';
import Inbox from 'lucide-react/icons/inbox';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { footerBar } from '@/components/shell/footer-bar';
import { EmptyState } from '@/components/ui/empty-state';
import type { ContactRow } from '@/lib/contracts/contact';
import { STATUS_LABEL } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import type { PipelineSort } from '@/lib/contracts/pipeline-sort';
import type { Result } from '@/lib/contracts/result';
import { logger } from '@/lib/logger';
import { cn } from '@/utils/cn';

import { useDelayedFlag } from '@/components/use-delayed-flag';

import { CardSkeleton } from './card-skeleton';
import { DraggableCard } from './draggable-card';
import { PAGE_SIZE } from './rows';
import { SortControl } from './sort-control';
import type { PipelineRow } from './rows';

export type ColumnProps = {
  status: Status;
  rows: PipelineRow[];
  matching: number;
  sort: PipelineSort;
  onSortChange(sort: PipelineSort): void;
  /** A filter that explains why the column is empty. */
  emptyReason?: string;
  /** No page left to ask for. */
  exhausted?: boolean;
  onMove(id: string, to: Status): Promise<Result<ContactRow>>;
  /** Resolves true once the next rows are in, false when the request failed. */
  onLoadMore(): Promise<boolean>;
  disabledReason?: string;
  /** This column's rows are being replaced (its sort or the filters changed). Cards give way to a skeleton after 300ms. */
  reloading?: boolean;
  className?: string;
  /** Where a dragged card can drop (ADR-0014). */
  sectionRef?: (el: Element | null) => void;
  /** A card from another column is over this one. */
  dropTarget?: boolean;
};

export function Column({
  status,
  rows,
  matching,
  sort,
  onSortChange,
  exhausted = false,
  emptyReason,
  onMove,
  onLoadMore,
  disabledReason,
  reloading = false,
  className,
  sectionRef,
  dropTarget = false,
}: ColumnProps) {
  const skeleton = useDelayedFlag(reloading);
  const label = STATUS_LABEL[status];
  const list = useRef<HTMLUListElement>(null);
  const inflight = useRef(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [announce, setAnnounce] = useState('');
  // Where the new rows start, so focus can follow the button that just turned into them.
  const focusFrom = useRef<number | null>(null);
  const left = Math.max(0, matching - rows.length);

  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || rows.length <= from) return;
    focusFrom.current = null;
    list.current
      ?.querySelectorAll<HTMLElement>('[data-card-link]')
      [from]?.focus();
  }, [rows.length]);

  async function loadMore() {
    if (inflight.current) return;
    inflight.current = true;
    setLoading(true);
    setFailed(false);
    setAnnounce('');
    const before = rows.length;
    focusFrom.current = before;
    const loaded = await onLoadMore().catch((e: unknown) => {
      logger.error('load more contacts', e, { status });
      return false;
    });
    inflight.current = false;
    setLoading(false);
    if (loaded) setAnnounce(`More ${label} contacts loaded.`);
    else {
      focusFrom.current = null;
      setFailed(true);
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`column-${status}`}
      data-drop-column={status}
      data-drop-target={dropTarget || undefined}
      className={cn(
        // The track frame is for the three-up board; on a phone the tabs name the column and the cards sit on the page.
        'md:bg-track md:rounded-surface flex min-h-0 min-w-0 flex-col gap-2 md:overflow-hidden md:p-2.5',
        // A drop target: the dashed outline is the cue that isn't colour alone, and it survives forced colours.
        'data-drop-target:bg-accent-soft data-drop-target:outline-accent data-drop-target:outline-2 data-drop-target:-outline-offset-2 data-drop-target:outline-dashed',
        className,
      )}
    >
      {/* Still the section's name; on a phone the tabs already show it with the count. */}
      <header className="flex items-center justify-between gap-2 px-1 py-0.5 max-md:sr-only">
        <h2
          id={`column-${status}`}
          tabIndex={-1}
          data-column={status}
          className="text-ink text-13 m-0 flex items-baseline gap-2 font-semibold outline-offset-2"
        >
          {label}{' '}
          <span className="text-ink-2 tnum font-normal">
            {formatCount(matching)}
            <span className="sr-only"> contacts</span>
          </span>
        </h2>
        {/* On a phone the one button beside the tabs sorts the visible column. */}
        <SortControl
          status={status}
          sort={sort}
          onChange={onSortChange}
          className="max-md:hidden"
        />
      </header>
      <div
        data-scroller
        className="flex min-h-0 flex-1 flex-col gap-2 md:overflow-y-auto"
      >
        {skeleton ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: Math.min(rows.length || 1, 6) }, (_, i) => (
              <CardSkeleton key={i} i={i} />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="max-md:border-line max-md:bg-surface rounded-surface max-md:border">
            <EmptyState
              icon={Inbox}
              title={`No ${label} contacts.`}
              description={emptyReason}
            />
          </div>
        ) : (
          <ul
            ref={list}
            aria-label={`${label} contacts`}
            className="tnum m-0 flex list-none flex-col gap-2 p-0"
          >
            {rows.map((r) => (
              <DraggableCard
                key={r.id}
                row={r}
                onMove={onMove}
                disabledReason={disabledReason}
              />
            ))}
          </ul>
        )}
      </div>
      {/* Outside the scroller: what is left stays in view however far the cards go. On a phone it is the sticky footer. */}
      {left > 0 && !exhausted && (
        <div className={cn(footerBar, 'max-md:gap-3 md:contents')}>
          {failed && (
            <p
              role="alert"
              className="text-overdue text-13 m-0 px-1 text-center font-medium max-md:shrink-0"
            >
              Couldn&apos;t load more.
            </p>
          )}
          <Button
            variant="ghost"
            pending={loading}
            pendingLabel="Loading…"
            onClick={() => void loadMore()}
            className="border-lead-border text-ink-2 tnum h-8 shrink-0 border-dashed bg-transparent max-md:h-9 max-md:flex-1"
          >
            {failed ? 'Retry' : `Show ${Math.min(PAGE_SIZE, left)} more`} ·{' '}
            {formatCount(left)} left
          </Button>
        </div>
      )}
      <p role="status" className="sr-only">
        {announce}
      </p>
    </section>
  );
}
