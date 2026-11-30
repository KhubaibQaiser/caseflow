'use client';

import { Button } from '@/components/ui/button';

import { Banner } from './banner';

export function ConflictBanner({
  busy,
  onReload,
}: {
  /** The newer copy is still loading. */
  busy: boolean;
  onReload(): void;
}) {
  return (
    <Banner
      tone="conflict"
      title="This contact was changed since you opened it."
      detail="Reload latest to see the newer version. Your unsaved edits are replaced, so re-apply them after."
    >
      <Button variant="ghost" size="sm" onClick={onReload} disabled={busy}>
        Reload latest
      </Button>
    </Banner>
  );
}

export { SaveFailedBanner } from './save-failed-banner';
