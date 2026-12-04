'use client';

import { useTransition } from 'react';
import type { ReactNode } from 'react';

import { TransitionContext } from '@/hooks/use-list-query';

/** One transition for the whole list, so the toolbar spinner and the dimmed rows agree. */
export function ListTransition({ children }: { children: ReactNode }) {
  const transition = useTransition();
  return <TransitionContext value={transition}>{children}</TransitionContext>;
}
