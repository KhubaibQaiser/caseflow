// @vitest-environment jsdom
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest';

import { consoleSink, setLogSink } from '@/lib/logger';

import type { Sdk } from './client';
import { INGEST_PATH } from './config';

type Client = typeof import('./client');

// A stand-in for the SDK that remembers who it is acting for, so a test can see whose events go out.
function fakeSdk() {
  const state = { distinctId: undefined as string | undefined };
  const captured: { event: string; props: unknown; distinctId?: string }[] = [];
  return {
    state,
    captured,
    init: vi.fn(),
    capture: vi.fn((event: string, props: unknown) => {
      captured.push({ event, props, distinctId: state.distinctId });
      return undefined;
    }),
    captureException: vi.fn(),
    identify: vi.fn((id: string) => {
      state.distinctId = id;
    }),
    reset: vi.fn(() => {
      state.distinctId = undefined;
    }),
  };
}

let client: Client;
let sdk: ReturnType<typeof fakeSdk>;
let loader: Mock<() => Promise<Sdk>>;

beforeEach(async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  vi.resetModules();
  client = await import('./client');
  sdk = fakeSdk();
  loader = vi.fn<() => Promise<Sdk>>(async () => sdk);
  client.setSdkLoader(loader);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
  setLogSink(consoleSink);
});

const sentErrors = () =>
  sdk.captureException.mock.calls.map(([error]) => error as Error);

describe('before the SDK has loaded', () => {
  it('sends an error and an unhandled rejection once it resolves, scrubbed', async () => {
    const leaky = new Error('Jane Doe <jane@example.com> not found');
    client.reportError(leaky, { operation: 'onerror' });
    client.reportError(new TypeError('phone 555-0100'), {
      operation: 'onunhandledrejection',
    });
    expect(sdk.captureException).not.toHaveBeenCalled();

    await client.loadSdk();

    const errors = sentErrors();
    expect(errors).toHaveLength(2);
    expect(errors[0]).not.toBe(leaky);
    expect(errors.map((e) => [e.name, e.message])).toEqual([
      ['Error', 'Error'],
      ['TypeError', 'TypeError'],
    ]);
    expect(JSON.stringify(sdk.captureException.mock.calls)).not.toMatch(
      /jane|555-0100/i,
    );
    expect(sdk.captureException.mock.calls[0]?.[1]).toMatchObject({
      operation: 'onerror',
    });
  });

  it('keeps 50 of 60 errors and drops the oldest', async () => {
    for (let n = 0; n < 60; n++) client.reportError(new Error('x'), { n });
    await client.loadSdk();
    const ns = sdk.captureException.mock.calls.map(
      ([, props]) => (props as { n: number }).n,
    );
    expect(client.QUEUE_LIMIT).toBe(50);
    expect(ns).toHaveLength(50);
    expect(ns[0]).toBe(10);
    expect(ns.at(-1)).toBe(59);
  });

  it('shares the cap between errors and events, and never drops an identity change', async () => {
    client.identify('u1', 'admin');
    for (let n = 0; n < 60; n++) client.track('signed_in', { role: 'admin' });
    await client.loadSdk();
    expect(sdk.identify).toHaveBeenCalledWith('u1', { role: 'admin' });
    expect(sdk.capture).toHaveBeenCalledTimes(50);
  });

  it('sends events and identity changes in the order they happened', async () => {
    client.track('signed_in', { role: 'admin' });
    client.identify('u1', 'admin');
    client.reset();
    client.track('signed_out', { role: 'admin' });
    await client.loadSdk();
    const order = [
      sdk.capture.mock.invocationCallOrder[0],
      sdk.identify.mock.invocationCallOrder[0],
      sdk.reset.mock.invocationCallOrder[0],
      sdk.capture.mock.invocationCallOrder[1],
    ];
    expect(order).toEqual([...order].sort((a, b) => (a ?? 0) - (b ?? 0)));
  });
});

describe('identity', () => {
  it('attaches no user to an event sent after reset, before or after load', async () => {
    client.identify('u1', 'admin');
    client.reset();
    client.track('sort_changed', { key: 'name', direction: 'asc' });
    await client.loadSdk();
    expect(sdk.captured.at(-1)).toMatchObject({ distinctId: undefined });

    client.identify('u2', 'viewer');
    client.reset();
    client.track('sort_changed', { key: 'name', direction: 'desc' });
    expect(sdk.captured.at(-1)).toMatchObject({ distinctId: undefined });
    expect(JSON.stringify(sdk.captured)).not.toContain('u1');
  });

  it('sets the user id and the role, nothing else', async () => {
    await client.loadSdk();
    client.identify('u1', 'viewer');
    expect(sdk.identify).toHaveBeenCalledExactlyOnceWith('u1', {
      role: 'viewer',
    });
  });
});

describe('session expiry', () => {
  it('sends session_expired with the identified role, then resets, before or after load', async () => {
    client.identify('u1', 'viewer');
    client.sessionExpired();
    await client.loadSdk();
    expect(sdk.capture).toHaveBeenCalledExactlyOnceWith('session_expired', {
      role: 'viewer',
    });
    expect(sdk.capture.mock.invocationCallOrder[0]).toBeLessThan(
      sdk.reset.mock.invocationCallOrder[0] ?? 0,
    );
    expect(sdk.state.distinctId).toBeUndefined();

    // The role is forgotten: a second expiry with nobody identified only resets.
    client.sessionExpired();
    expect(sdk.capture).toHaveBeenCalledTimes(1);
    expect(sdk.reset).toHaveBeenCalledTimes(2);
  });
});

describe('after the SDK has loaded', () => {
  it('passes events straight through', async () => {
    await client.loadSdk();
    client.track('page_changed', { page: 2, pageSize: 250 });
    expect(sdk.capture).toHaveBeenCalledExactlyOnceWith('page_changed', {
      page: 2,
      pageSize: 250,
    });
  });

  it('hands the SDK a fresh scrubbed error, never the original', async () => {
    await client.loadSdk();
    const original = Object.assign(new Error('Jane Doe'), {
      cause: 'jane@example.com',
      extra: 'phone',
    });
    client.reportError(original, { digest: 'd1', note: 'two words' });
    const [sent, props] = sdk.captureException.mock.calls[0] ?? [];
    expect(sent).not.toBe(original);
    expect(sent).not.toHaveProperty('cause');
    expect(sent).not.toHaveProperty('extra');
    expect((sent as Error).message).toBe('Error');
    expect(props).toEqual({ digest: 'd1' });
  });
});

describe('init options', () => {
  it('points at the proxy path and turns every extra feature off', async () => {
    await client.loadSdk();
    const [token, options] = sdk.init.mock.calls[0] ?? [];
    expect(token).toBe('phc_test');
    expect(options).toMatchObject({
      api_host: INGEST_PATH,
      ui_host: 'https://us.posthog.com',
      autocapture: false,
      disable_session_recording: true,
      person_profiles: 'identified_only',
      persistence: 'localStorage',
      capture_pageview: false,
      capture_pageleave: false,
      capture_exceptions: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      rageclick: false,
      disable_surveys: true,
      disable_conversations: true,
      disable_product_tours: true,
      disable_web_experiments: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      opt_in_site_apps: false,
      save_referrer: false,
      save_campaign_params: false,
      disable_scroll_properties: true,
    });
    expect(options).toHaveProperty('before_send');
  });

  it('loads the SDK once however often it is asked', async () => {
    await Promise.all([client.loadSdk(), client.loadSdk()]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(sdk.init).toHaveBeenCalledTimes(1);
  });
});

describe('before_send', () => {
  async function beforeSend() {
    await client.loadSdk();
    const options = sdk.init.mock.calls[0]?.[1] as {
      before_send: (cr: unknown) => Record<string, unknown> | null;
    };
    return options.before_send;
  }

  const pageview = () => ({
    uuid: 'e1',
    event: '$pageview',
    properties: {
      route: '/contacts/[id]',
      $current_url: 'https://app.test/contacts/abc?q=jane',
      $pathname: '/contacts/abc',
      $host: 'app.test',
      $referrer: 'https://www.google.com/search?q=jane',
      $referring_domain: 'www.google.com',
      $prev_pageview_pathname: '/contacts',
      $session_entry_url: 'https://app.test/contacts?q=jane',
      $session_entry_pathname: '/contacts',
      $session_entry_referrer: 'https://x.test/',
      $session_entry_utm_source: 'mail',
      title: 'Jane Doe | Caseflow',
      ph_keyword: 'jane',
      $search_engine: 'google',
      utm_source: 'mail',
      $raw_user_agent: 'Mozilla/5.0 (X11; Linux)',
      $browser: 'Chrome',
      $os: 'Mac OS X',
      $device_type: 'Desktop',
      $screen_width: 1440,
      $lib: 'web',
      $lib_version: '1.456.7',
    },
    $set: { role: 'admin', $current_url: 'https://app.test/x' },
    $set_once: {
      $initial_current_url: 'https://app.test/?q=jane',
      $initial_referrer: 'https://x.test/',
      $initial_pathname: '/',
      $initial_utm_source: 'mail',
    },
  });

  it('removes every URL, path, referrer, title and search value', async () => {
    const result = (await beforeSend())(pageview());
    expect(result?.properties).toEqual({
      route: '/contacts/[id]',
      $host: 'app.test',
      $browser: 'Chrome',
      $os: 'Mac OS X',
      $device_type: 'Desktop',
      $screen_width: 1440,
      $lib: 'web',
      $lib_version: '1.456.7',
    });
    expect(result?.$set).toEqual({ role: 'admin' });
    expect(result?.$set_once).toEqual({});
  });

  it('keeps an exception whose message is scrubbed again', async () => {
    const send = await beforeSend();
    const result = send({
      uuid: 'e2',
      event: '$exception',
      properties: {
        $exception_list: [
          {
            type: 'TypeError',
            value: 'Jane Doe is not valid',
            stacktrace: { type: 'raw', frames: [{ function: 'save' }] },
          },
          { type: 'DataError', value: 'DB22P02' },
        ],
        $exception_values: ['Jane Doe is not valid'],
      },
    });
    expect(result?.properties).toEqual({
      $exception_list: [
        {
          type: 'TypeError',
          value: 'TypeError',
          stacktrace: { type: 'raw', frames: [{ function: 'save' }] },
        },
        { type: 'DataError', value: 'DB22P02' },
      ],
    });
  });

  it('drops an exception event it cannot read', async () => {
    const send = await beforeSend();
    expect(
      send({ uuid: 'e3', event: '$exception', properties: { x: 1 } }),
    ).toBeNull();
  });
});

describe('when the SDK cannot load', () => {
  it('stays a no-op, does not throw, warns once and leaves no rejection', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = Object.assign(new Error('Loading chunk 7 failed'), {
      name: 'ChunkLoadError',
    });
    client.setSdkLoader(async () => {
      throw error;
    });
    client.reportError(new Error('before'));
    client.track('signed_in', { role: 'admin' });

    await expect(client.loadSdk()).resolves.toBeUndefined();

    expect(() => {
      client.track('signed_in', { role: 'admin' });
      client.reportError(new Error('after'));
      client.identify('u1', 'admin');
      client.reset();
      client.browserSink.error('op', new Error('x'));
      client.browserSink.warn('op', new Error('x'));
    }).not.toThrow();
    await client.loadSdk();

    expect(sdk.capture).not.toHaveBeenCalled();
    expect(sdk.captureException).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    const line = String(warn.mock.calls[0]?.[0]);
    expect(line).toContain('load');
    expect(line).toContain('ChunkLoadError');
    expect(line).not.toContain('chunk 7');
  });

  it('does not throw when an SDK call throws', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await client.loadSdk();
    sdk.capture.mockImplementation(() => {
      throw new RangeError('private text');
    });
    expect(() => client.track('signed_in', { role: 'admin' })).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('RangeError');
    expect(String(warn.mock.calls[0]?.[0])).not.toContain('private');
  });
});

describe('with reporting off', () => {
  it('queues nothing and never loads the SDK', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', '');
    client.track('signed_in', { role: 'admin' });
    client.reportError(new Error('x'));
    await client.loadSdk();
    expect(loader).not.toHaveBeenCalled();
    expect(sdk.init).not.toHaveBeenCalled();
  });
});

describe('browserSink', () => {
  it('reports logger.error as an exception with its operation and scrubbed context', async () => {
    await client.loadSdk();
    client.browserSink.error('save contact', new Error('Jane'), {
      digest: 'd1',
      who: 'Jane Doe',
    });
    const [sent, props] = sdk.captureException.mock.calls[0] ?? [];
    expect((sent as Error).message).toBe('Error');
    expect(props).toEqual({ digest: 'd1', operation: 'save contact' });
  });

  it('reports logger.warn as the warning_logged event, not an exception', async () => {
    await client.loadSdk();
    client.browserSink.warn('load notes', new Error('Jane'), { digest: 'd1' });
    expect(sdk.captureException).not.toHaveBeenCalled();
    expect(sdk.capture).toHaveBeenCalledExactlyOnceWith('warning_logged', {
      operation: 'load notes',
    });
  });

  it('never reports through the logger', async () => {
    const sink = { error: vi.fn(), warn: vi.fn() };
    setLogSink(sink);
    await client.loadSdk();
    client.browserSink.error('op', new Error('x'));
    client.browserSink.warn('op', new Error('x'));
    expect(sink.error).not.toHaveBeenCalled();
    expect(sink.warn).not.toHaveBeenCalled();
  });
});

describe('startSdkLoad', () => {
  const readyState = (value: string) =>
    Object.defineProperty(document, 'readyState', {
      value,
      configurable: true,
    });
  afterEach(() => Reflect.deleteProperty(document, 'readyState'));

  it('loads the SDK in an idle moment when the page has already loaded', async () => {
    vi.useFakeTimers();
    readyState('complete');
    client.startSdkLoad();
    expect(loader).not.toHaveBeenCalled();
    await vi.runAllTimersAsync();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('waits for the load event when the page is still loading', async () => {
    vi.useFakeTimers();
    readyState('loading');
    client.startSdkLoad();
    await vi.runAllTimersAsync();
    expect(loader).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    await vi.runAllTimersAsync();
    expect(loader).toHaveBeenCalledTimes(1);
  });
});

describe('operation names', () => {
  it('keeps a plain operation and replaces one that holds an email address', async () => {
    await client.loadSdk();
    client.browserSink.error('save contact', new Error('x'));
    client.browserSink.error('save jane@example.com', new Error('x'));
    client.browserSink.warn('load jane@example.com', new Error('x'));
    expect(sdk.captureException.mock.calls.map((c) => c[1])).toEqual([
      { operation: 'save contact' },
      { operation: '(unsafe)' },
    ]);
    expect(sdk.capture).toHaveBeenCalledExactlyOnceWith('warning_logged', {
      operation: '(unsafe)',
    });
  });
});

describe('exception frames', () => {
  async function send(frames: Record<string, unknown>[]) {
    await client.loadSdk();
    const options = sdk.init.mock.calls[0]?.[1] as {
      before_send: (cr: unknown) => {
        properties: {
          $exception_list: { stacktrace: { frames: unknown[] } }[];
        };
      } | null;
    };
    const result = options.before_send({
      uuid: 'e',
      event: '$exception',
      properties: {
        $exception_list: [
          { type: 'Error', value: 'x', stacktrace: { type: 'raw', frames } },
        ],
      },
    });
    return result?.properties.$exception_list[0]?.stacktrace.frames;
  }

  it('keeps origin and path of a /_next/ file and drops its query and hash', async () => {
    expect(
      await send([
        {
          filename: `${location.origin}/_next/static/chunks/x.js?dpl=abc#h`,
          abs_path: `${location.origin}/_next/static/chunks/x.js?dpl=abc`,
          lineno: 3,
          colno: 9,
        },
      ]),
    ).toEqual([
      {
        filename: `${location.origin}/_next/static/chunks/x.js`,
        abs_path: `${location.origin}/_next/static/chunks/x.js`,
        lineno: 3,
        colno: 9,
      },
    ]);
  });

  it('replaces a page URL, an inline script and another origin with a placeholder', async () => {
    const frames = await send([
      { filename: 'https://app.test/contacts/abc?q=jane', lineno: 1 },
      { filename: 'https://evil.test/_next/x.js', lineno: 2 },
      { filename: 'chrome-extension://abc/inject.js', lineno: 3 },
      { filename: `${location.origin}/_next/../contacts/abc`, lineno: 4 },
    ]);
    expect(frames).toEqual([
      { filename: 'inline:/redacted', lineno: 1 },
      { filename: 'inline:/redacted', lineno: 2 },
      { filename: 'inline:/redacted', lineno: 3 },
      { filename: 'inline:/redacted', lineno: 4 },
    ]);
  });

  it('leaves a frame with no filename alone and drops source context and vars', async () => {
    expect(
      await send([
        { function: 'f', lineno: 1 },
        { filename: undefined, context_line: 'jane', vars: { a: 'jane' } },
      ]),
    ).toEqual([{ function: 'f', lineno: 1 }, { filename: undefined }]);
  });

  async function stackOf(lines: string[]) {
    await client.loadSdk();
    const error = new Error('Jane');
    error.stack = ['Error: Jane', ...lines].join('\n');
    client.reportError(error);
    return (sdk.captureException.mock.calls.at(-1)?.[0] as Error).stack ?? '';
  }

  it('drops a whole query that holds parentheses or spaces, in a stack string', async () => {
    const stack = await stackOf([
      '    at fn (https://host/contacts?q=(jane):10:5)',
      'fn@https://host/contacts?q=(jane doe):10:5',
      '    at fn (https://host/contacts?q=a) b (c):10:5)',
      '    at https://host/contacts?q=(jane):10',
      `    at k (${location.origin}/_next/static/chunks/a.js?v=1:10:5)`,
    ]);
    expect(stack).not.toMatch(/jane|q=|doe|\) b/);
    expect(stack).toContain('at fn (inline:/redacted:10:5)');
    expect(stack).toContain('fn@inline:/redacted:10:5');
    expect(stack).toContain('at inline:/redacted:10');
    expect(stack).toContain(
      `at k (${location.origin}/_next/static/chunks/a.js:10:5)`,
    );
  });

  it('drops a whole query that holds parentheses or spaces, in a parsed frame', async () => {
    expect(
      await send([
        { filename: 'https://host/contacts?q=(jane doe)', lineno: 10 },
        { filename: `${location.origin}/_next/static/chunks/a.js?v=1` },
      ]),
    ).toEqual([
      { filename: 'inline:/redacted', lineno: 10 },
      { filename: `${location.origin}/_next/static/chunks/a.js` },
    ]);
  });

  it('treats a location with no scheme as the placeholder, except a bare /_next/ path', async () => {
    const stack = await stackOf([
      '    at x (/contacts/abc:3:4)',
      'y@/contacts/abc?q=jane:5:6',
      '    at z (/_next/static/chunks/b.js?v=1:7:8)',
    ]);
    expect(stack).not.toMatch(/contacts|abc|jane/);
    expect(stack).toContain('at x (inline:/redacted:3:4)');
    expect(stack).toContain('y@inline:/redacted:5:6');
    expect(stack).toContain('at z (/_next/static/chunks/b.js:7:8)');
    expect(
      await send([
        { filename: '/contacts/abc', lineno: 1 },
        { filename: '/_next/static/chunks/b.js?v=1', lineno: 2 },
      ]),
    ).toEqual([
      { filename: 'inline:/redacted', lineno: 1 },
      { filename: '/_next/static/chunks/b.js', lineno: 2 },
    ]);
  });

  it('rewrites a Safari line that is only a location, and leaves a header with trailing digits alone', async () => {
    const stack = await stackOf([
      'https://host/contacts/abc?q=jane:10:5',
      `${location.origin}/_next/static/chunks/a.js?v=1:10:5`,
      '/contacts/abc?q=jane:3:4',
      'DataError at 22:5 stays',
    ]);
    expect(stack).not.toMatch(/contacts|abc|jane|q=/);
    expect(stack).toContain('\ninline:/redacted:10:5\n');
    expect(stack).toContain(
      `\n${location.origin}/_next/static/chunks/a.js:10:5\n`,
    );
    expect(stack).toContain('\ninline:/redacted:3:4\n');
    expect(stack).toContain('DataError at 22:5 stays');
  });

  it('rejects a percent-encoded dot segment in a /_next/ path', async () => {
    const stack = await stackOf([
      `    at x (${location.origin}/_next/static/%2e%2E/contacts/abc:1:2)`,
    ]);
    expect(stack).toContain('at x (inline:/redacted:1:2)');
    expect(
      await send([
        { filename: `${location.origin}/_next/static/%2e%2e/contacts/abc` },
      ]),
    ).toEqual([{ filename: 'inline:/redacted' }]);
  });

  it('strips URLs out of the stack string it hands the SDK', async () => {
    await client.loadSdk();
    const error = new Error('Jane');
    error.stack = [
      'Error: Jane',
      '    at f (https://app.test/contacts/abc?q=jane:1:2)',
      `    at g (${location.origin}/_next/static/chunks/x.js?dpl=abc:5:6)`,
      'h@https://app.test/contacts/abc?q=jane:7:8',
    ].join('\n');
    client.reportError(error);
    const sent = sdk.captureException.mock.calls[0]?.[0] as Error;
    expect(sent.stack).not.toMatch(/contacts\/abc|q=jane|dpl=abc/);
    expect(sent.stack).toContain('at f (inline:/redacted:1:2)');
    expect(sent.stack).toContain(
      `at g (${location.origin}/_next/static/chunks/x.js:5:6)`,
    );
    expect(sent.stack).toContain('h@inline:/redacted:7:8');
  });
});
