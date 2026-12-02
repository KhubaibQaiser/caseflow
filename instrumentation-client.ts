import { browserSink, reportError, startSdkLoad } from '@/lib/analytics/client';
import { analyticsConfig } from '@/lib/analytics/config';
import { consoleSink, setLogSink } from '@/lib/logger';

// With no token reporting is off: no handlers, no queue, no SDK import.
if (analyticsConfig()) {
  window.addEventListener('error', (e) =>
    reportError(e.error ?? new Error(e.message), {
      operation: 'onerror',
    }),
  );
  window.addEventListener('unhandledrejection', (e) =>
    reportError(e.reason, { operation: 'onunhandledrejection' }),
  );
  setLogSink({
    error: (...args) => {
      consoleSink.error(...args);
      browserSink.error(...args);
    },
    warn: (...args) => {
      consoleSink.warn(...args);
      browserSink.warn(...args);
    },
  });
  startSdkLoad();
}
