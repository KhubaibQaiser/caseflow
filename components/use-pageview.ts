'use client';

import { useParams, usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { pageview, type PageParams } from '@/lib/analytics/client';

/** Sends `$pageview` on first load and on each path change. Search params are never read. */
export function usePageview() {
  const pathname = usePathname();
  const params = useParams<PageParams>();
  useEffect(() => {
    pageview(pathname, params);
    // The params change with the path; a new object on the same path is not a new page view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}
