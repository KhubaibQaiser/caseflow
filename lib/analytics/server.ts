import 'server-only';

import { headers } from 'next/headers';
import { after } from 'next/server';
import type { PostHog, PostHogOptions } from 'posthog-node';
import { z } from 'zod';

import { NoProfileError } from '@/lib/auth/viewer';
import type { Role } from '@/lib/contracts/permissions';
import { DataError } from '@/lib/data/supabase';
import type { LogContext, LogSink } from '@/lib/logger';

import { analyticsConfig, SERVER_HOST } from './config';
import type { AnalyticsEvents, EventName } from './events';
import { OWN_ERROR_NAMES, scrub, scrubContext } from './scrub';

export type RequestInfo = { userAgent: string | null; country: string | null };
type Who = { userId: string; role: Role } | null;

/** The two SDK methods we use. Each resolves after its HTTP send attempt, which is the flush a serverless function needs. */
export type ServerClient = Pick<
  PostHog,
  'captureImmediate' | 'captureExceptionImmediate'
>;

// The SDK defaults (10 s timeout, 3 retries) could hold a Server Action for about 40 s when PostHog is down.
const REQUEST_TIMEOUT_MS = 2000;
const MAX_RETRIES = 0;

type ClientConstructor = new (
  apiKey: string,
  options: PostHogOptions,
) => ServerClient;

let client: ServerClient | null = null;
let pending: Promise<ServerClient | null> | null = null;
let factory: () => Promise<ServerClient | null> = () => createClient();

/** TEST SEAM ONLY: a fake client, or null to reset. */
export function setClientForTest(next: ServerClient | null) {
  client = next;
  pending = null;
}

/** TEST SEAM ONLY: replaces how the client is created, or null to restore. */
export function setClientFactoryForTest(
  next: (() => Promise<ServerClient | null>) | null,
) {
  factory = next ?? (() => createClient());
  client = null;
  pending = null;
}

/** Exported so a test can see the constructor options. `PostHogClass` defaults to the real SDK. */
export async function createClient(
  PostHogClass?: ClientConstructor,
): Promise<ServerClient | null> {
  const config = analyticsConfig();
  if (!config) return null;
  const Ctor = PostHogClass ?? (await import('posthog-node')).PostHog;
  return new Ctor(config.token, {
    host: SERVER_HOST,
    requestTimeout: REQUEST_TIMEOUT_MS,
    captureMaxRetries: MAX_RETRIES,
  });
}

// One client per server instance; concurrent first sends share one creation, and a failed creation is retried.
async function getClient(): Promise<ServerClient | null> {
  if (client) return client;
  pending ??= factory().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  client = await pending;
  return client;
}

// Not routed through `logger` (that would loop); name only, the message can hold user text.
function logFailure(operation: string, error: unknown) {
  console.error(
    `[caseflow] analytics ${operation} failed: ${error instanceof Error ? error.name : 'NonError'}`,
  );
}

async function safely(operation: string, send: () => Promise<void>) {
  try {
    await send();
  } catch (error) {
    // Reporting must never break a request; the console line is the only trace.
    logFailure(operation, error);
  }
}

const personOf = (who: Who) =>
  who ? { distinctId: who.userId, $set: { role: who.role } } : {};

/** A message survives only for a real instance of our own classes, not for an error that merely carries the name. */
function scrubServer(cause: unknown) {
  const own = cause instanceof DataError || cause instanceof NoProfileError;
  if (!own && cause instanceof Error && OWN_ERROR_NAMES.includes(cause.name)) {
    const plain = new Error(cause.message);
    plain.stack = cause.stack?.replace(cause.name, 'Error');
    return scrub(plain);
  }
  return scrub(cause);
}

function sendException(
  cause: unknown,
  properties: Record<string, unknown>,
  who: Who,
) {
  return safely('exception report', async () => {
    const c = await getClient();
    if (!c) return;
    const { name, message, stack } = scrubServer(cause);
    const safe = new Error(message);
    safe.name = name;
    safe.stack = stack;
    const { distinctId, $set } = personOf(who);
    await c.captureExceptionImmediate(safe, {
      ...(distinctId ? { distinctId } : {}),
      properties: {
        ...properties,
        ...($set ? { $set } : {}),
        $geoip_disable: true,
      },
    });
  });
}

/** Never rejects. Reports an exception with its route; `who` null sends it without a person. */
export function reportServerError(
  cause: unknown,
  where: { routePath: string; routeType: string; method: string },
  who: Who,
): Promise<void> {
  return sendException(cause, { ...where, runtime: 'server' }, who);
}

/** Never rejects. `who` null sends the event without a person. */
export function trackServer<E extends EventName>(
  event: E,
  props: AnalyticsEvents[E],
  who: Who,
  request: RequestInfo,
): Promise<void> {
  return safely(`event ${event}`, async () => {
    const c = await getClient();
    if (!c) return;
    const { distinctId, $set } = personOf(who);
    await c.captureImmediate({
      ...(distinctId ? { distinctId } : {}),
      event,
      properties: {
        ...props,
        ...(request.userAgent ? { $raw_user_agent: request.userAgent } : {}),
        ...(request.country ? { $geoip_country_code: request.country } : {}),
        $geoip_disable: true,
        ...($set ? { $set } : {}),
      },
    });
  });
}

/**
 * A sink call is synchronous, so the send is handed to `after()` to keep the function alive past the response.
 * Outside a request scope (module load, `register`) `after()` throws; there the send is fire-and-forget,
 * which is fine because the process is long-lived at that point and not about to freeze.
 */
function keepAlive(operation: string, send: Promise<void>) {
  try {
    after(send);
  } catch (error) {
    // A sink must never throw into app code: the send already runs, so after() failing costs only the keep-alive.
    const expected =
      error instanceof Error &&
      error.message.startsWith('`after` was called outside a request scope');
    if (!expected) logFailure(`${operation} keep-alive`, error);
  }
}

// The sink has no viewer, so it reports without a person. The returned promises never reject.
export const serverSink: LogSink = {
  error: (operation, cause, context?: LogContext) => {
    keepAlive(
      'error sink',
      sendException(
        cause,
        { ...scrubContext(context), operation, runtime: 'server' },
        null,
      ),
    );
  },
  warn: (operation) => {
    keepAlive(
      'warn sink',
      trackServer('warning_logged', { operation }, null, {
        userAgent: null,
        country: null,
      }),
    );
  },
};

// Header values are untrusted: a bad value becomes null instead of a throw.
const UserAgent = z.string().max(512).nullable().catch(null);
const Country = z
  .string()
  .regex(/^[A-Z]{2}$/)
  .nullable()
  .catch(null);

/** Reads the user agent and Vercel's country header from `headers()`. Call it inside a Server Action or a render. */
export async function requestInfo(): Promise<RequestInfo> {
  const h = await headers();
  return {
    userAgent: UserAgent.parse(h.get('user-agent')),
    country: Country.parse(h.get('x-vercel-ip-country')),
  };
}
