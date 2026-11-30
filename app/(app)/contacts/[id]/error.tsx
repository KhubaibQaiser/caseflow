'use client';

import { useTransition } from 'react';

import { ButtonLink } from '@/components/ui/button-link';
import { ErrorState } from '@/components/ui/error-state';
import { PageState } from '@/components/ui/page-state';

import { useErrorReason } from '../../../use-error-reason';

const REASON: Record<ReturnType<typeof useErrorReason>, string> = {
  network: 'Check your connection and retry.',
  server: "The server didn't respond. Retry in a moment.",
  unexpected: 'Something went wrong showing it.',
};

// Never error.message: it can carry server detail.
export default function ContactError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const reason = useErrorReason(error, 'render contact');
  const [retrying, startTransition] = useTransition();
  return (
    <PageState>
      <title>Contact didn&apos;t load · Caseflow</title>
      <ErrorState
        page
        title="This contact didn't load."
        description={REASON[reason]}
        // retry() re-fetches the segment's server data; reset() would re-render the stale payload.
        onRetry={() => startTransition(() => retry())}
        retrying={retrying}
        action={
          <ButtonLink href="/contacts" variant="link">
            Back to contacts
          </ButtonLink>
        }
      />
    </PageState>
  );
}
