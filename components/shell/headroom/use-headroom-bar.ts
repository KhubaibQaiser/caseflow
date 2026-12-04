import { useCallback, useRef } from 'react';

import { useHeadroom } from './use-headroom';

/** Headroom for a subheader. With `pin`, the second child stays in view, so only the first row hides. */
export function useHeadroomBar(pin: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const measure = useCallback(
    (el: HTMLElement) => {
      const pinned = pin ? el.children[1] : null;
      return pinned instanceof HTMLElement
        ? pinned.offsetTop - parseFloat(getComputedStyle(el).paddingTop)
        : el.offsetHeight;
    },
    [pin],
  );
  return { root, ...useHeadroom(root, measure) };
}
