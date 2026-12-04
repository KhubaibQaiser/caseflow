import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react/types';

import { cn } from '@/utils/cn';

import { PageHeading } from '../page-heading';

type StateShellProps = {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  descriptionClassName?: string;
  role?: 'alert';
  /** The whole page is this state: the title becomes the focused h1. */
  page?: boolean;
  children?: ReactNode;
};

/** The icon, title, description and actions stack shared by EmptyState and ErrorState. */
export function StateShell({
  icon: Icon,
  title,
  description,
  descriptionClassName,
  role,
  page = false,
  children,
}: StateShellProps) {
  return (
    <div
      role={role}
      className={cn(
        'flex flex-col items-center px-2 py-5 text-center',
        page ? 'gap-2 text-sm' : 'text-13 gap-1.5',
      )}
    >
      <Icon
        aria-hidden
        className={cn('text-ink-2', page ? 'size-6.5' : 'size-5.5')}
      />
      {page ? (
        <PageHeading className="text-ink m-0 text-xl font-semibold text-balance">
          {title}
        </PageHeading>
      ) : (
        <p className="text-ink m-0 font-semibold">{title}</p>
      )}
      {description && (
        <p
          className={cn(
            'text-ink-2 m-0 mb-1.5',
            descriptionClassName,
            page && 'max-w-state-description mb-3',
          )}
        >
          {description}
        </p>
      )}
      {children}
    </div>
  );
}
