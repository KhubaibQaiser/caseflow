'use client';

import { PAGE_SIZES } from '@/lib/contracts/list-query';

import { useListQuery } from '@/hooks/use-list-query';

/** The checked page size, and how a picked value writes back to the URL. */
export function usePageSizeMenu() {
  const [query, setQuery] = useListQuery();
  const select = (v: string) => {
    const size = PAGE_SIZES.find((n) => String(n) === v);
    if (size) setQuery({ size });
  };
  return { value: String(query.size), select };
}
