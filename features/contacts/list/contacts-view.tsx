'use client';

import { ListTransition } from '../url-state';
import { BusyRegion } from './busy-region';
import { Results } from './results';
import type { ContactsViewProps } from './results';

export { BusyRegion };

export function ContactsView(props: ContactsViewProps) {
  return (
    <ListTransition>
      <Results {...props} />
    </ListTransition>
  );
}
