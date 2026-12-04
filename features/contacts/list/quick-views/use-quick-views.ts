'use client';

import { usePathname } from 'next/navigation';

import { useListQuery } from '@/hooks/use-list-query';

/** The list's query, and the path the quick-view links stay on. */
export function useQuickViews() {
  const [query, setQuery] = useListQuery();
  // The board shares this toolbar: its links stay on the board. (null outside the app router, as in tests.)
  const path = usePathname() ?? '/contacts';
  return { query, setQuery, path };
}
