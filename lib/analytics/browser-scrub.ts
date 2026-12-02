import type { CaptureResult, PostHogConfig } from 'posthog-js';

import type { Role } from '@/lib/contracts/permissions';

import type { Op, PageParams, Sdk } from './client';
import type { AnalyticsConfig } from './config';
import { scrub, scrubContext } from './scrub';

/** Loaded with the SDK, never in first load: the scrub rules and the SDK-facing gates. */

/** A fresh error built from `scrub`'s output, so the original's message, `cause` and extra fields never leave. */
export function freshError(cause: unknown): Error {
  const s = scrub(cause);
  const error = new Error(s.message);
  error.name = s.name;
  // With no stack the SDK would parse this file's own frames; a header-only stack has none.
  error.stack = s.stack ?? `${s.name}: ${s.message}`;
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

/** The second gate: an exception's message passes the same rule as everything else. */
function scrubExceptionList(list: unknown): ExceptionEntry[] | null {
  if (!Array.isArray(list) || !list.every(isEntry)) return null;
  return list.map((entry) => {
    const shape = new Error(typeof entry.value === 'string' ? entry.value : '');
    shape.name = typeof entry.type === 'string' ? entry.type : 'Error';
    return { ...entry, value: scrub(shape).message };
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
          sdk.capture(op.event, op.props);
          break;
        case 'error':
          sdk.captureException(freshError(op.cause), {
            ...scrubContext(op.context),
            ...(op.operation === undefined ? {} : { operation: op.operation }),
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

/** `/contacts/abc` with `{ id: 'abc' }` becomes `/contacts/[id]`. A value it cannot place fails closed, never leaks. */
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
    if (at === -1) return '/(unmatched)';
    segments.splice(
      at,
      parts.length,
      Array.isArray(value) ? `[...${name}]` : `[${name}]`,
    );
    from = at + 1;
  }
  return segments.join('/');
}
