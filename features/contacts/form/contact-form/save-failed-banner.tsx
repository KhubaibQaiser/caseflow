'use client';

import { Button } from '@/components/ui/button';

import { Banner } from '../../../../components/form/banner/banner';

export function SaveFailedBanner({
  message,
  onRetry,
}: {
  /** Set when retrying can't help (no permission, contact deleted). */
  message?: string;
  onRetry?(): void;
}) {
  return (
    <Banner
      tone="failed"
      title={message ?? 'Save failed. Your changes are still here.'}
    >
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </Banner>
  );
}
