'use client';

import UsersRound from 'lucide-react/icons/users-round';

import { EmptyState } from '@/components/ui/state-shell/empty-state';
import { Can } from '@/lib/auth/permissions-context';

import { listFrame } from './frame';
import { NewContactLink } from './new-contact-link';

export function FirstRun() {
  return (
    <div className={listFrame}>
      <Can
        p="contacts.write"
        fallback={
          <EmptyState
            icon={UsersRound}
            title="No contacts yet. An admin can add them."
          />
        }
      >
        <EmptyState
          icon={UsersRound}
          title="No contacts yet."
          // The header already has the primary New contact; one primary per screen.
          action={<NewContactLink variant="ghost" />}
        />
      </Can>
    </div>
  );
}
