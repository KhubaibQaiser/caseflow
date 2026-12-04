'use client';

import { ButtonLink } from '@/components/ui/button-link';
import { ErrorState } from '@/components/ui/state-shell/error-state';
import { PageState } from '@/components/ui/page-state';

import type { ReasonClass } from './reason-class';
import { useErrorContent } from './use-error-content';

const REASON: Record<ReasonClass, string> = {
  network: 'Network error. Check your connection, then retry.',
  server: 'Server error. Retry in a moment.',
  unexpected: 'Unexpected error. Retry, or start again from contacts.',
};

// Shows the reason class and digest only: never error.message or a stack.
export function ErrorContent({
  error,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  const { kind, digest, retrying, onRetry } = useErrorContent(error, reset);

  return (
    <PageState>
      <title>Something broke · Caseflow</title>
      <meta name="robots" content="noindex" />
      <ErrorState
        page
        title="Something broke on our side."
        description={
          <>
            {REASON[kind]}
            {digest && (
              <span className="mt-1 block">
                Reference{' '}
                <span className="text-ink tnum font-medium select-all">
                  {digest}
                </span>
              </span>
            )}
          </>
        }
        onRetry={onRetry}
        retrying={retrying}
        action={
          <ButtonLink href="/contacts" variant="link">
            Go to contacts
          </ButtonLink>
        }
      />
    </PageState>
  );
}
