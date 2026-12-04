'use client';

import type { MouseEvent } from 'react';

import { MEDIA_WIDE } from '@/components/media';
import { serializeListQuery } from '@/lib/contracts/list-query';

import { useListQuery } from '@/hooks/use-list-query';

/** Back to the top of the new page, with focus on the table caption (or the card list on mobile). */
function revealResults() {
  for (const el of document.querySelectorAll<HTMLElement>(
    '[data-results-scroll]',
  ))
    el.scrollTop = 0;
  for (const el of document.querySelectorAll<HTMLElement>(
    '[data-results-focus]',
  )) {
    // A hidden (display: none) candidate can't take focus; try the next one.
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue;
    if (!el.closest('[data-results-scroll]')) {
      // Phone: the cards scroll with the page, so back to the very top, under the subheader.
      // md in rem, like the layout's max-md, so script and layout agree whatever the browser's default font size.
      if (window.matchMedia(MEDIA_WIDE).matches)
        el.scrollIntoView?.({ block: 'start' });
      else window.scrollTo({ top: 0 });
    }
    return;
  }
}

/** Real links, so a new tab or no JS still works; a plain click stays in the transition. */
export function usePageLink() {
  const [query, setQuery] = useListQuery();
  return (target: number) => ({
    href: serializeListQuery('/contacts', { ...query, page: target }),
    onClick(event: MouseEvent<HTMLAnchorElement>) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      setQuery({ page: target });
      revealResults();
    },
  });
}
