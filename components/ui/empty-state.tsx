import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react/types';

import { StateShell } from './state-shell';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** The whole page is this state: the title becomes the focused h1. */
  page?: boolean;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  page,
}: EmptyStateProps) {
  return (
    <StateShell
      icon={icon}
      title={title}
      description={description}
      // anywhere: user text (a 100-character search) must wrap rather than widen the page.
      descriptionClassName="wrap-anywhere"
      page={page}
    >
      {action}
    </StateShell>
  );
}
