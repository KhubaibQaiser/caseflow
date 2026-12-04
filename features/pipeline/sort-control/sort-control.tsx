'use client';

import { Suspense, lazy } from 'react';

import { useLazyMenu } from '@/components/use-lazy-menu';
import type { Status } from '@/lib/contracts/enums';
import type { PipelineSort } from '@/lib/contracts/pipeline-sort';

import { SortButton } from './sort-button';

/** Starts loading the menu code; the stand-in calls it on hover and focus. */
const preloadSortMenu = () => import('./sort-menu');
const SortMenu = lazy(() =>
  preloadSortMenu().then((m) => ({ default: m.SortMenu })),
);

/** A column's sort button and menu. A click before the menu's code arrives opens it as soon as it mounts. */
export function SortControl({
  status,
  sort,
  onChange,
  iconOnly,
  className,
}: {
  status: Status;
  sort: PipelineSort;
  onChange(sort: PipelineSort): void;
  iconOnly?: boolean;
  className?: string;
}) {
  const { wantOpen, preload, request } = useLazyMenu(preloadSortMenu);
  return (
    <Suspense
      fallback={
        <SortButton
          status={status}
          sort={sort}
          iconOnly={iconOnly}
          className={className}
          onPointerEnter={preload}
          onFocus={preload}
          onClick={request}
        />
      }
    >
      <SortMenu
        status={status}
        sort={sort}
        onChange={onChange}
        iconOnly={iconOnly}
        className={className}
        defaultOpen={wantOpen}
      />
    </Suspense>
  );
}
