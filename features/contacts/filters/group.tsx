'use client';

import ChevronDown from 'lucide-react/icons/chevron-down';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { useGroupId } from './use-group-id';

const headingClass = 'text-ink-2 text-xs font-semibold';
/**
 * One filter group. Open groups are plain headings; a collapsible one (the comp's "more" rows) is a
 * details with a chevron. The title carries the selected count so a collapsed group still shows it.
 * The 18px gap below lives here, so the side panel and the sheet space groups alike.
 */
export function Group({
  title,
  selected = 0,
  collapsible = false,
  defaultOpen = true,
  children,
}: {
  title: string;
  selected?: number;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const id = useGroupId();
  const label = selected > 0 ? `${title} · ${selected}` : title;
  const body = (
    <div role="group" aria-labelledby={id} className="flex flex-col">
      {children}
    </div>
  );
  if (!collapsible)
    return (
      <div className="not-last:mb-4.5">
        <h3
          id={id}
          className={cn(headingClass, 'tnum mb-1 flex min-h-7 items-center')}
        >
          {label}
        </h3>
        {body}
      </div>
    );
  return (
    <details open={defaultOpen} className="group not-last:mb-4.5">
      <summary
        id={id}
        className={cn(
          headingClass,
          'hover:text-ink border-line mb-1 flex min-h-7 cursor-pointer list-none items-center justify-between border-t py-1.5 [&::-webkit-details-marker]:hidden',
        )}
      >
        <span className="tnum">{label}</span>
        <ChevronDown
          aria-hidden
          className="size-4 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      {body}
    </details>
  );
}
