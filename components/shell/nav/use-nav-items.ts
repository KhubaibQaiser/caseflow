import { usePathname } from 'next/navigation';

import { NAV, isCurrent } from './nav';

/** The main nav entries, each flagged with whether the current route is inside it. */
export function useNavItems() {
  const pathname = usePathname();
  return NAV.map((item) => ({
    ...item,
    current: isCurrent(pathname, item.href),
  }));
}
