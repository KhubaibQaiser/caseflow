'use client';

import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { headroomLayout } from '../headroom-layout';
import { useHeadroomBar } from './use-headroom-bar';

/**
 * Below md: the page's subheader, stuck under the top bar. It slides up out of view on scroll down and back on
 * scroll up, over the content (transform only, so nothing reflows). With `pin`, `children` stay in view and
 * only `title` leaves. md+: an ordinary block.
 * -mt-2/pt-2 and -mb-2/pb-2 give the stuck bar room without moving anything.
 */
export function Headroom({
  title,
  children,
  pin = false,
}: {
  title: ReactNode;
  children?: ReactNode;
  pin?: boolean;
}) {
  const { root, hidden, floating, animated } = useHeadroomBar(pin);
  // Pinned children stay reachable; only the title row is taken out of the tab order.
  const off = hidden ? ({ inert: true, 'aria-hidden': true } as const) : {};
  return (
    <div
      ref={root}
      data-headroom
      {...(pin ? {} : off)}
      className={cn(
        headroomLayout,
        animated &&
          'max-md:transition-lift max-md:duration-200 max-md:ease-out',
        hidden && 'max-md:headroom-hidden',
        floating && !hidden && 'max-md:shadow-raised',
      )}
    >
      <div {...(pin ? off : {})} className="md:contents">
        {title}
      </div>
      {children}
    </div>
  );
}
