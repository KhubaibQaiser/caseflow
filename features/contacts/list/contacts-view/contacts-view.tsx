'use client';

import { ListTransition } from '../../list-transition';
import { Results } from './results';
import type { ContactsViewProps } from './results';

export function ContactsView(props: ContactsViewProps) {
  return (
    <ListTransition>
      <Results {...props} />
    </ListTransition>
  );
}
