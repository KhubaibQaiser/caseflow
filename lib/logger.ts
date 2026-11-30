/**
 * The one place app code reports a failure. It runs in the browser and on the server, so it has
 * no `server-only`. Today it writes to the console; a tracker (Sentry, PostHog) plugs in with
 * `setLogSink` from `instrumentation.ts` on the server and `instrumentation-client.ts` in the
 * browser (Next's two instrumentation entry points). Neither file exists yet.
 *
 * Privacy: never log names, emails, phone numbers, note text, passwords, tokens or cookies.
 * Ids and error codes are fine. For a database error log `code` and `message`, never `details`
 * or `hint`, which can hold row values. For a sign-in failure log the error `code` and `status`.
 */

export type LogContext = Record<
  string,
  string | number | boolean | null | undefined
>;

/** `error`: an operation failed and the user was told, or the request failed. `warn`: it failed and the code recovered unseen. */
export type LogSink = {
  error: (operation: string, cause: unknown, context?: LogContext) => void;
  warn: (operation: string, cause: unknown, context?: LogContext) => void;
};

export const consoleSink: LogSink = {
  error: (operation, cause, context) =>
    console.error(`[caseflow] ${operation} failed`, context ?? {}, cause),
  warn: (operation, cause, context) =>
    console.warn(`[caseflow] ${operation} failed`, context ?? {}, cause),
};

let sink: LogSink = consoleSink;

export function setLogSink(next: LogSink) {
  sink = next;
}

export const logger = {
  error: (operation: string, cause: unknown, context?: LogContext) =>
    sink.error(operation, cause, context),
  warn: (operation: string, cause: unknown, context?: LogContext) =>
    sink.warn(operation, cause, context),
};
