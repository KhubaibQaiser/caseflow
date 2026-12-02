'use client';

import { usePageview } from './use-pageview';

/** Renders nothing; sends a page view for every screen, signed in or not. */
export function AnalyticsPageview() {
  usePageview();
  return null;
}
