'use client';

import type { ReactNode } from 'react';
import CircleAlert from 'lucide-react/icons/circle-alert';

import { Button } from '../button';
import { StateShell } from './state-shell';

type ErrorStateProps = {
  title: string;
  description: ReactNode;
  onRetry?(): void;
  retrying?: boolean;
  /** Sits beside Retry. */
  action?: ReactNode;
  /** The whole page is this state: the title becomes the focused h1. */
  page?: boolean;
};

export function ErrorState({
  title,
  description,
  onRetry,
  retrying = false,
  action,
  page = false,
}: ErrorStateProps) {
  return (
    <StateShell
      icon={CircleAlert}
      title={title}
      description={description}
      role="alert"
      page={page}
    >
      {(onRetry || action) && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {onRetry && (
            <Button
              variant="primary"
              pending={retrying}
              pendingLabel="Retrying…"
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
          {action}
        </div>
      )}
    </StateShell>
  );
}
