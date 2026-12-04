'use client';

import SearchX from 'lucide-react/icons/search-x';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/state-shell/empty-state';

import { listFrame } from '../frame';
import { useFiltered } from './use-filtered';

export function Filtered() {
  const { applied, searchOnly, clear } = useFiltered();
  return (
    <div className={listFrame}>
      <EmptyState
        icon={SearchX}
        title={
          searchOnly
            ? 'No contacts match this search.'
            : 'No contacts match these filters.'
        }
        description={applied}
        action={
          <Button variant="ghost" onClick={clear}>
            Clear filters
          </Button>
        }
      />
    </div>
  );
}
