'use client';

import { useState } from 'react';

import type { FilterDraftState } from './use-filter-draft';
import { useIsDesktop } from '@/hooks/use-filters-panel';

export function useGroups(d: FilterDraftState) {
  const desktop = useIsDesktop();
  // Open what holds a selection, plus the groups the mockups show open (more of them on desktop). Fixed at mount so editing never collapses a group.
  const [initial] = useState(() => {
    const v = d.draft;
    const set = (...x: unknown[]) => x.some(Boolean);
    return {
      status: true,
      fu: true,
      matter: set(v.matter),
      source: set(v.source),
      created: set(v.createdFrom, v.createdTo),
    };
  });
  return { desktop, initial };
}
