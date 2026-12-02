export type AnalyticsConfig = {
  token: string;
  apiHost: string;
  uiHost: string;
} | null;

/** Same-origin proxy path for PostHog capture requests. Used by next.config.ts, proxy.ts and the SDK. */
export const INGEST_PATH = '/cf-ingest';

/** Where the server SDK sends events: straight to PostHog US, not through the browser's proxy path. */
export const SERVER_HOST = 'https://us.i.posthog.com';

/** null means reporting is off (no token), a deliberate state for local dev and tests. */
export function analyticsConfig(): AnalyticsConfig {
  // Written out in full so Next inlines it in the browser bundle.
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return null;
  return { token, apiHost: INGEST_PATH, uiHost: 'https://us.posthog.com' };
}
