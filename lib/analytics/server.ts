import 'server-only';

import { headers } from 'next/headers';
import type { PostHog } from 'posthog-node';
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

let client: ServerClient | null = null;
let pending: Promise<ServerClient | null> | null = null;

/** Test seam: a fake client, or null to reset. */
export function setClientForTest(next: ServerClient | null) {
  client = next;
  pending = null;
}

async function createClient(): Promise<ServerClient | null> {
  const config = analyticsConfig();
  if (!config) return null;
  const { PostHog } = await import('posthog-node');
  return new PostHog(config.token, { host: SERVER_HOST });
}

// One client per server instance; concurrent first sends share one creation.
async function getClient(): Promise<ServerClient | null> {
  if (client) return client;
  pending ??= createClient();
  client = await pending;
  return client;
}

async function safely(operation: string, send: () => Promise<void>) {
  try {
    await send();
  } catch (error) {
    // Reporting must never break a request. Not routed through `logger` (that would loop); name only, the message can hold user text.
    console.error(
      `[caseflow] analytics ${operation} failed: ${error instanceof Error ? error.name : 'NonError'}`,
    );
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

// The sink has no viewer, so it reports without a person. The returned promises never reject.
export const serverSink: LogSink = {
  error: (operation, cause, context?: LogContext) => {
    void sendException(
      cause,
      { ...scrubContext(context), operation, runtime: 'server' },
      null,
    );
  },
  warn: (operation) => {
    void trackServer('warning_logged', { operation }, null, {
      userAgent: null,
      country: null,
    });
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
