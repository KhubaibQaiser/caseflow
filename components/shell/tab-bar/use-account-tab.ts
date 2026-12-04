import { useEffect, useRef, useState } from 'react';

/** Open state for the Account sheet; closing it returns focus to the tab that opened it. */
export function useAccountTab() {
  const [open, setOpen] = useState(false);
  const tab = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    // The unmounting dialog restores focus on a 0ms timer; queue ours after it so the tab wins.
    if (wasOpen.current && !open) setTimeout(() => tab.current?.focus(), 0);
    wasOpen.current = open;
  }, [open]);
  return {
    open,
    tab,
    show: () => setOpen(true),
    hide: () => setOpen(false),
  };
}
