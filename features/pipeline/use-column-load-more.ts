'use client';

import { useEffect, useRef, useState } from 'react';

import { STATUS_LABEL } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import { logger } from '@/lib/logger';

/** "Show 50 more" for one column: the request, its failed and announced states, and focus on the first new card. */
export function useColumnLoadMore(
  status: Status,
  rowCount: number,
  onLoadMore: () => Promise<boolean>,
) {
  const list = useRef<HTMLUListElement>(null);
  const inflight = useRef(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [announce, setAnnounce] = useState('');
  // Where the new rows start, so focus can follow the button that just turned into them.
  const focusFrom = useRef<number | null>(null);

  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || rowCount <= from) return;
    focusFrom.current = null;
    list.current
      ?.querySelectorAll<HTMLElement>('[data-card-link]')
      [from]?.focus();
  }, [rowCount]);

  async function loadMore() {
    if (inflight.current) return;
    inflight.current = true;
    setLoading(true);
    setFailed(false);
    setAnnounce('');
    focusFrom.current = rowCount;
    const loaded = await onLoadMore().catch((e: unknown) => {
      logger.error('load more contacts', e, { status });
      return false;
    });
    inflight.current = false;
    setLoading(false);
    if (loaded) setAnnounce(`More ${STATUS_LABEL[status]} contacts loaded.`);
    else {
      focusFrom.current = null;
      setFailed(true);
    }
  }

  return { list, loading, failed, announce, loadMore };
}
