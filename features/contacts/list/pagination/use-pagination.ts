'use client';

import { PAGE_SIZES } from '@/lib/contracts/list-query';

import { useListQuery } from '@/hooks/use-list-query';
import { usePageLink } from '../use-page-link';

/** The pager's page links, the "from–to" range and the page-size write. */
export function usePagination(
  page: number,
  pageSize: number,
  matching: number,
) {
  const [, setQuery] = useListQuery();
  const link = usePageLink();
  const last = Math.max(1, Math.ceil(matching / pageSize));
  const from = Math.min((page - 1) * pageSize + 1, matching);
  const to = Math.min(page * pageSize, matching);
  const selectSize = (value: string) => {
    const size = PAGE_SIZES.find((n) => String(n) === value);
    if (size) setQuery({ size });
  };
  return { link, last, from, to, selectSize };
}
