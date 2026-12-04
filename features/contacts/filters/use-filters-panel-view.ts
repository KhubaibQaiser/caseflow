'use client';

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { useListQuery } from '@/hooks/use-list-query';
import { MESSAGES } from './filter-messages';
import { pickDraft, useFilterDraft } from './use-filter-draft';
import { useIsDesktop } from '@/hooks/use-filters-panel';

/** The panel's draft, Apply and Cancel, why Apply is blocked, and whether the side panel is still on screen. */
export function useFiltersPanelView(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  returnFocusTo?: RefObject<HTMLElement | null>,
) {
  const desktop = useIsDesktop();
  const [query, setQuery] = useListQuery();
  const applied = pickDraft(query);
  const draft = useFilterDraft(applied);

  // A fresh draft each time the panel opens, and whenever the URL changes under it (chip removed, back button).
  const stamp = `${open}|${JSON.stringify(applied)}`;
  const [seen, setSeen] = useState(stamp);
  if (seen !== stamp) {
    setSeen(stamp);
    draft.reset();
  }

  // Apply closes the panel, so a second click of a double-click must not write again.
  const sent = useRef(false);
  useEffect(() => {
    if (open) sent.current = false;
  }, [open]);

  const apply = () => {
    if (sent.current || !draft.valid) return;
    sent.current = true;
    if (draft.dirty) setQuery(draft.apply());
    onOpenChange(false);
  };
  const cancel = () => onOpenChange(false);

  // The side panel lingers for a beat as it closes: the second click of a double-click on Apply lands on it,
  // not on the table behind (which would steal focus from the Filters button).
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => {
      // A click on the lingering panel moved focus into it; hand it back before it unmounts.
      if (document.activeElement?.closest('#filters-panel'))
        returnFocusTo?.current?.focus();
      setShown(false);
    }, 200);
    return () => clearTimeout(t);
  }, [open, returnFocusTo]);

  const blocked = !draft.valid
    ? MESSAGES[draft.errors.fu ?? 'reversed']
    : undefined;

  return { desktop, draft, apply, cancel, shown, blocked };
}
