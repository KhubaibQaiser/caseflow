'use client';

import { useListQuery } from '@/hooks/use-list-query';
import { SORT_OPTIONS, sortLabel } from '../columns';

/** The sort menu's checked value and label, and how a picked value writes back to the URL. */
export function useSortMenu() {
  const [query, setQuery] = useListQuery();
  const select = (v: string) => {
    const option = SORT_OPTIONS.find((o) => v.startsWith(`${o.key}:`));
    if (option)
      setQuery({
        sort: option.key,
        dir: v.endsWith(':desc') ? 'desc' : 'asc',
      });
  };
  return {
    value: `${query.sort}:${query.dir}`,
    label: sortLabel(query.sort, query.dir),
    select,
  };
}
