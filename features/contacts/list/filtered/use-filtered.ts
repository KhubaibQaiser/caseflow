'use client';

import { useListQuery } from '@/hooks/use-list-query';
import { CLEAR_ALL, activeFilters } from '../active-filters';
import { SEARCH_ID } from '../toolbar/toolbar';

/** What the filtered-out list says about the query, and the way back from it. */
export function useFiltered() {
  const [query, setQuery] = useListQuery();
  const text = query.q?.trim();
  const applied = [
    ...(text ? [`Search: “${text}”`] : []),
    ...activeFilters(query).map((f) => `${f.label}: ${f.value}`),
  ].join(' · ');
  const searchOnly = Boolean(text) && activeFilters(query).length === 0;
  const clear = () => {
    setQuery(CLEAR_ALL);
    // The button goes with the empty state; search is where the next try starts.
    document.getElementById(SEARCH_ID)?.focus();
  };
  return { applied, searchOnly, clear };
}
