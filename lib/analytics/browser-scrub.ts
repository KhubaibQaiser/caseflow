import type { CaptureResult, PostHogConfig } from 'posthog-js';

import type { Role } from '@/lib/contracts/permissions';

import type { Op, PageParams, Sdk } from './client';
import type { AnalyticsConfig } from './config';
import { scrub, scrubContext } from './scrub';

/** Loaded with the SDK, never in first load: the scrub rules and the SDK-facing gates. */

/** A fresh error built from `scrub`'s output, so the original's message, `cause` and extra fields never leave. */
// The SDK's Chrome and Gecko line parsers both read `scheme:/…` as a file name, so a frame with this keeps its line and column.
const INLINE = 'inline:/redacted';

// Only our own build output is useful to source-map symbolication; any other URL or path can hold a page path, an id or a query.
function frameUrl(url: string): string {
  const own = new RegExp(`^(?:${escapeRegExp(location.origin)})?/_next/[^?#]*`);
  const match = own.exec(url)?.[0];
  return match && !/\.\.|%2e/i.test(match) ? match : INLINE;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A stack line ends in its location, `:line` or `:line:col`: everything before that, back to the frame's
// prefix, is the URL, whatever characters (spaces, parentheses) a query holds. The header line has no location.
const CHROME_LINE = /^(\s+at (?:.*? \()?)(.+?)((?::\d+){1,2}\)?)$/;
const GECKO_LINE = /^([^@\n]*@)(.+?)((?::\d+){1,2})$/;
// Safari can print a location alone. It must start like one, so a header such as `DataError: code 22:5` is left as it is.
const BARE_LINE = /^(\s*)((?:[a-z][a-z0-9+.-]*:\/\/|\/).+?)((?::\d+){1,2})$/i;

/** Replaces the location of every stack line, keeping the `:line:col`. */
function stackWithoutUrls(stack: string): string {
  return stack
    .split('\n')
    .map((line) => {
      const match =
        CHROME_LINE.exec(line) ?? GECKO_LINE.exec(line) ?? BARE_LINE.exec(line);
      if (!match) return line;
      const [, prefix = '', url = '', position = ''] = match;
      return prefix + frameUrl(url) + position;
    })
    .join('\n');
}

export function freshError(cause: unknown): Error {
  const s = scrub(cause);
  const error = new Error(s.message);
  error.name = s.name;
  // With no stack the SDK would parse this file's own frames; a header-only stack has none.
  error.stack = s.stack ? stackWithoutUrls(s.stack) : `${s.name}: ${s.message}`;
  return error;
}

// Properties the SDK adds that hold a URL, path, referrer, page title or search text.
const DROPPED_KEYS = new Set([
  '$current_url',
  '$pathname',
  '$referrer',
  '$referring_domain',
  '$prev_pageview_pathname',
  '$search_engine',
  'ph_keyword',
  'title',
  '$exception_values',
  '$raw_user_agent',
  'gclid',
  'fbclid',
  'msclkid',
  'gad_source',
  'mc_cid',
  'li_fat_id',
]);
const DROPPED_PREFIXES = ['$session_entry_', '$initial_', 'utm_'];

const isDropped = (key: string) =>
  DROPPED_KEYS.has(key) || DROPPED_PREFIXES.some((p) => key.startsWith(p));

function clean<T extends Record<string, unknown>>(props: T): T {
  return Object.fromEntries(
    Object.entries(props).filter(([key]) => !isDropped(key)),
  ) as T;
}

type ExceptionEntry = Record<string, unknown>;

const isEntry = (v: unknown): v is ExceptionEntry =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const FRAME_DROPPED = ['context_line', 'pre_context', 'post_context', 'vars'];

// `filename` and `abs_path` are the frame fields that hold a URL; `module` is only set by the Node parser.
function scrubStacktrace(stacktrace: ExceptionEntry): ExceptionEntry {
  if (!Array.isArray(stacktrace.frames)) return stacktrace;
  return {
    ...stacktrace,
    frames: stacktrace.frames.map((frame: unknown) => {
      if (!isEntry(frame)) return frame;
      const out = Object.fromEntries(
        Object.entries(frame).filter(([key]) => !FRAME_DROPPED.includes(key)),
      );
      for (const key of ['filename', 'abs_path'])
        if (typeof out[key] === 'string') out[key] = frameUrl(out[key]);
      return out;
    }),
  };
}

/** The second gate: an exception's message passes the same rule as everything else. */
function scrubExceptionList(list: unknown): ExceptionEntry[] | null {
  if (!Array.isArray(list) || !list.every(isEntry)) return null;
  return list.map((entry) => {
    const shape = new Error(typeof entry.value === 'string' ? entry.value : '');
    shape.name = typeof entry.type === 'string' ? entry.type : 'Error';
    return {
      ...entry,
      value: scrub(shape).message,
      ...(isEntry(entry.stacktrace)
        ? { stacktrace: scrubStacktrace(entry.stacktrace) }
        : {}),
    };
  });
}

/** SDK `before_send`: strips URL-bearing properties and scrubs `$exception` messages. Returning null drops the event. */
export function beforeSend(result: CaptureResult): CaptureResult | null {
  const out: CaptureResult = {
    ...result,
    properties: clean(result.properties),
  };
  if (result.$set) out.$set = clean(result.$set);
  if (result.$set_once) out.$set_once = clean(result.$set_once);
  if (result.event === '$exception') {
    const list = scrubExceptionList(out.properties.$exception_list);
    if (!list) return null;
    out.properties = { ...out.properties, $exception_list: list };
  }
  return out;
}

export function sdkOptions(config: NonNullable<AnalyticsConfig>) {
  const options: Partial<PostHogConfig> = {
    api_host: config.apiHost,
    ui_host: config.uiHost,
    person_profiles: 'identified_only',
    // First-party storage only: no cookie rides along on every request to our own server.
    persistence: 'localStorage',
    before_send: beforeSend,
    // Our own handlers are the only source of page views and exceptions.
    capture_pageview: false,
    capture_pageleave: false,
    capture_exceptions: false,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_conversations: true,
    disable_product_tours: true,
    disable_web_experiments: true,
    opt_in_site_apps: false,
    // No script injected, no remote config or flags request: the CSP stays 'self' and nothing calls out alone.
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    // The URL and the referrer never reach persistence, so they cannot come back as $initial_* or session entry.
    save_referrer: false,
    save_campaign_params: false,
    disable_scroll_properties: true,
  };
  return options;
}

// ponytail: a guard against an email in a name only. Operation names are code constants ("save contact"); this would not stop a name or a phone number built from data.
const SAFE_OPERATION = /^[A-Za-z0-9_.:/[\] -]{1,64}$/;
const safeOperation = (operation: string) =>
  SAFE_OPERATION.test(operation) ? operation : '(unsafe)';

/** Initialises the SDK and returns the function that sends one op. Reporting must never break the page, so a throw becomes one warning line. */
export async function start(
  config: NonNullable<AnalyticsConfig>,
  warn: (operation: string, error: unknown) => void,
  loadSdk: () => Promise<Sdk> = () =>
    import('posthog-js/no-external').then((m) => m.default),
): Promise<(op: Op) => void> {
  const sdk = await loadSdk();
  sdk.init(config.token, sdkOptions(config));
  let role: Role | undefined;
  return (op) => {
    try {
      switch (op.kind) {
        case 'track':
          sdk.capture(
            op.event,
            op.event === 'warning_logged' && 'operation' in op.props
              ? { operation: safeOperation(op.props.operation) }
              : op.props,
          );
          break;
        case 'error':
          sdk.captureException(freshError(op.cause), {
            ...scrubContext(op.context),
            ...(op.operation === undefined
              ? {}
              : { operation: safeOperation(op.operation) }),
          });
          break;
        case 'pageview':
          sdk.capture('$pageview', {
            route: routePattern(op.pathname, op.params),
          });
          break;
        case 'identify':
          role = op.role;
          sdk.identify(op.userId, { role: op.role });
          break;
        case 'expired':
          if (role) sdk.capture('session_expired', { role });
          role = undefined;
          sdk.reset();
          break;
        case 'reset':
          role = undefined;
          sdk.reset();
          break;
        default:
          op satisfies never;
      }
    } catch (error) {
      // Safe to swallow: this is the reporting path itself, and it must not report to itself.
      warn(op.kind, error);
    }
  };
}

/** Every page under app/ as a route pattern. A test walks app/ and keeps this list exact. */
export const ROUTES: ReadonlySet<string> = new Set([
  '/',
  '/[...missing]',
  '/contacts',
  '/contacts/[id]',
  '/contacts/[id]/edit',
  '/contacts/new',
  '/dev/auth',
  '/dev/components',
  '/dev/contact-form',
  '/dev/forbidden',
  '/dev/skeleton/[name]',
  '/dev/toast',
  '/login',
  '/pipeline',
]);

const UNMATCHED = '/(unmatched)';

/**
 * `/contacts/abc` with `{ id: 'abc' }` becomes `/contacts/[id]`. The result is a listed route or `/(unmatched)`,
 * never the real path: with no params, a value that cannot be placed, or a segment left over, it fails closed.
 */
export function routePattern(pathname: string, params: PageParams): string {
  const segments = pathname.split('/');
  let from = 0;
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined) continue;
    const parts = Array.isArray(value) ? value : [value];
    const at = segments.findIndex(
      (_, i) =>
        i >= from &&
        parts.every((p, j) => {
          const seg = segments[i + j];
          return seg === p || seg === encodeURIComponent(p);
        }),
    );
    if (at === -1) return UNMATCHED;
    segments.splice(
      at,
      parts.length,
      Array.isArray(value) ? `[...${name}]` : `[${name}]`,
    );
    from = at + 1;
  }
  const route = segments.join('/');
  return ROUTES.has(route) ? route : UNMATCHED;
}
