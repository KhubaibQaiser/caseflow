'use client';

import type { ReactNode } from 'react';
import CircleAlert from 'lucide-react/icons/circle-alert';
import TriangleAlert from 'lucide-react/icons/triangle-alert';

import { cn } from '@/utils/cn';

import { useFocusOnMount } from './use-focus-on-mount';

// Takes focus when it appears, so its buttons are the next Tab stop and the alert is announced.
export function Banner({
  tone,
  title,
  detail,
  children,
}: {
  tone: 'conflict' | 'failed';
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  const ref = useFocusOnMount();
  const Icon = tone === 'conflict' ? TriangleAlert : CircleAlert;
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className={cn(
        'rounded-ctl text-13 flex flex-wrap items-center gap-x-3 gap-y-2.5 px-3 py-2.5',
        tone === 'conflict'
          ? 'bg-today-bg text-today'
          : 'bg-overdue-bg text-overdue',
      )}
    >
      <div className="flex min-w-48 flex-1 items-start gap-3">
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <div>
          <p className="m-0 font-semibold">{title}</p>
          {detail && <p className="m-0 mt-0.5">{detail}</p>}
        </div>
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
