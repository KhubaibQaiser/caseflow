import type { Instrumentation } from 'next';

import { analyticsConfig } from '@/lib/analytics/config';
import { consoleSink, setLogSink } from '@/lib/logger';

// `posthog-node` needs Node APIs, so both exports do nothing in the Edge runtime and load it on demand.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (!analyticsConfig()) {
    console.info(
      '[caseflow] analytics off: NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is not set',
    );
    return;
  }
  const { serverSink } = await import('@/lib/analytics/server');
  setLogSink({
    error: (...args) => {
      consoleSink.error(...args);
      serverSink.error(...args);
    },
    warn: (...args) => {
      consoleSink.warn(...args);
      serverSink.warn(...args);
    },
  });
}

export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { reportServerError } = await import('@/lib/analytics/server');
  // `request.path` can hold ids and a query, and `request.headers` the session cookie: send the route pattern and method only.
  await reportServerError(
    error,
    {
      routePath: context.routePath,
      routeType: context.routeType,
      method: request.method,
    },
    null,
  );
};
