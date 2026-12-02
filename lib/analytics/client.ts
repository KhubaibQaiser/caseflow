import type { PostHog } from 'posthog-js';

import type { Role } from '@/lib/contracts/permissions';
import type { LogContext, LogSink } from '@/lib/logger';

import { analyticsConfig } from './config';
import type { AnalyticsEvents, EventName } from './events';

/** Everything queued before the SDK is ready: errors and events. Identity changes are never dropped. */
export const QUEUE_LIMIT = 50;

export type Sdk = Pick<
  PostHog,
  'init' | 'capture' | 'captureException' | 'identify' | 'reset'
>;
export type PageParams = Record<string, string | string[] | undefined>;

/** One thing to send. Plain data, so the code that sends it can load with the SDK. */
export type Op =
  | { kind: 'track'; event: EventName; props: AnalyticsEvents[EventName] }
  | {
      kind: 'error';
      cause: unknown;
      context?: LogContext;
      operation?: string;
    }
  | { kind: 'pageview'; pathname: string; params: PageParams }
  | { kind: 'identify'; userId: string; role: Role }
  | { kind: 'expired' }
  | { kind: 'reset' };

let loadSdkModule: (() => Promise<Sdk>) | undefined;

/** Test seam: swaps the dynamic import of the SDK. */
export function setSdkLoader(loader: () => Promise<Sdk>) {
  loadSdkModule = loader;
}

let send: ((op: Op) => void) | null = null;
let failed = false;
let loading: Promise<void> | null = null;
let queue: Op[] = [];
let warned = false;

/** One console line for the first reporting failure, the operation and the error's name only. Never reported to itself. */
export function warnOnce(operation: string, error: unknown) {
  if (warned) return;
  warned = true;
  console.warn(
    `analytics ${operation} failed: ${error instanceof Error ? error.name : 'NonError'}`,
  );
}

const droppable = (op: Op) =>
  !['identify', 'expired', 'reset'].includes(op.kind);

function enqueue(op: Op) {
  if (failed || !analyticsConfig()) return;
  if (send) return send(op);
  queue.push(op);
  if (queue.filter(droppable).length > QUEUE_LIMIT)
    queue.splice(queue.findIndex(droppable), 1);
}

/** Loads the SDK once, then sends what queued. A blocked chunk (ad blocker) turns reporting off for good. Never rejects. */
export async function loadSdk(): Promise<void> {
  const config = analyticsConfig();
  if (!config || failed) return;
  await (loading ??= (async () => {
    try {
      // One lazy chunk holds the SDK and the scrub rules, so first load carries only this file's queue.
      send = await (
        await import('./browser-scrub')
      ).start(config, warnOnce, loadSdkModule);
    } catch (error) {
      // Safe to swallow: a blocked chunk is an expected state, and reporting must not report itself.
      failed = true;
      warnOnce('load', error);
    }
    // After a failure `send` is null and the queue is dropped.
    const pending = queue;
    queue = [];
    if (send) pending.forEach(send);
  })());
}

/** Loads the SDK in the first idle moment once the page has loaded (now, if it already has). */
export function startSdkLoad() {
  const idle = () => (window.requestIdleCallback ?? setTimeout)(loadSdk);
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle);
}

export function track<E extends EventName>(
  event: E,
  props: AnalyticsEvents[E],
) {
  enqueue({ kind: 'track', event, props });
}

export function reportError(cause: unknown, context?: LogContext) {
  enqueue({ kind: 'error', cause, context });
}

/** `$pageview` with the route pattern; the pattern is built in the lazy chunk, so the real path never leaves. */
export function pageview(pathname: string, params: PageParams) {
  enqueue({ kind: 'pageview', pathname, params });
}

export function identify(userId: string, role: Role) {
  enqueue({ kind: 'identify', userId, role });
}

/** The session ran out: sends `session_expired` with the identified role, then resets. */
export function sessionExpired() {
  enqueue({ kind: 'expired' });
}

export function reset() {
  enqueue({ kind: 'reset' });
}

/** Never calls `logger`: a reporting failure must not loop back into reporting. */
export const browserSink: LogSink = {
  error: (operation, cause, context) =>
    enqueue({ kind: 'error', cause, context, operation }),
  warn: (operation) => track('warning_logged', { operation }),
};
