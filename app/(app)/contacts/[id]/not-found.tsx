import UserRoundX from 'lucide-react/icons/user-round-x';

import { ButtonLink } from '@/components/ui/button-link';
import { EmptyState } from '@/components/ui/state-shell/empty-state';
import { PageState } from '@/components/ui/page-state';

const TITLE = 'Contact not found · Caseflow';

export default function ContactNotFound() {
  return (
    <PageState>
      <title>{TITLE}</title>
      <EmptyState
        page
        icon={UserRoundX}
        title="This contact doesn't exist."
        description="It may have been mistyped, or the link is out of date."
        action={
          <ButtonLink href="/contacts" variant="primary">
            Back to contacts
          </ButtonLink>
        }
      />
    </PageState>
  );
}
