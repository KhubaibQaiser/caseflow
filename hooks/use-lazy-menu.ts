import { useState } from 'react';

/**
 * The shared half of a lazy menu: `preload` starts the menu's code from the stand-in button,
 * and a click before the code arrives sets `wantOpen`, which the menu takes as `defaultOpen`.
 */
export function useLazyMenu(load: () => Promise<unknown>) {
  const [wantOpen, setWantOpen] = useState(false);
  return {
    wantOpen,
    preload: () => void load(),
    request: () => setWantOpen(true),
  };
}
