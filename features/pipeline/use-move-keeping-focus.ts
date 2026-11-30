import { useLayoutEffect, useRef } from 'react';

import { useStableCallback } from '@/components/use-stable-callback';
import type { ContactRow } from '@/lib/contracts/contact';
import { STATUSES } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';

import type { Columns } from './rows';

/**
 * `move` that hands the keyboard on. A card that leaves takes the keyboard's place with it: focus its
 * neighbour (or the column's heading when it was the only card), or the card that came back. The target
 * is dropped once used. The returned function never changes identity, so cards memoised on it stay put.
 */
export function useMoveKeepingFocus(
  columns: Columns,
  move: (id: string, to: Status) => Promise<Result<ContactRow>>,
) {
  const focus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!focus.current) return;
    const el = document.querySelector<HTMLElement>(focus.current);
    if (!el) return;
    focus.current = null;
    el.focus();
  });
  return useStableCallback(async (id: string, to: Status) => {
    const from = STATUSES.find((s) => columns[s].rows.some((r) => r.id === id));
    const rows = from ? columns[from].rows : [];
    const i = rows.findIndex((r) => r.id === id);
    const next = rows[i + 1] ?? rows[i - 1];
    if (from)
      focus.current = next
        ? `[data-card="${CSS.escape(next.id)}"] [data-card-link]`
        : `[data-column="${from}"]`;
    const result = await move(id, to);
    if (!result.ok)
      // Back where it was: the rollback render is next, and its layout effect returns the keyboard to the card.
      focus.current = `[data-card="${CSS.escape(id)}"] button`;
    else
      // Whatever is unused cannot appear (a card counted but not shown): don't hold it.
      requestAnimationFrame(() => {
        focus.current = null;
      });
    return result;
  });
}
