import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/state-shell/error-state';
import { PageState } from '@/components/ui/page-state';

/**
 * Signed in, but no profile row (NoProfileError). Never sends the user to /login:
 * the proxy would bounce them straight back. The (app) layout renders this.
 */
export function NoAccessState({
  signOut,
}: {
  signOut: () => Promise<void> | void;
}): ReactNode {
  return (
    <PageState>
      <title>No access · Caseflow</title>
      <ErrorState
        page
        title="No access."
        description="Your account isn't set up yet. Ask an admin."
        action={
          <form action={signOut}>
            <Button type="submit" variant="ghost">
              Sign out
            </Button>
          </form>
        }
      />
    </PageState>
  );
}
