// @vitest-environment jsdom
import { gunzipSync } from 'node:zlib';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The real posthog-js/no-external with every transport stubbed: no network, a fake clock for its batching timer.
it('sends only same-origin requests, adds no script, and leaks no URL, query or title', async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  const urls: string[] = [];
  const bodies: string[] = [];
  const record = (url: unknown, body: unknown) => {
    urls.push(String(url));
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
      const bytes = body instanceof ArrayBuffer ? body : body.buffer;
      bodies.push(gunzipSync(Buffer.from(bytes as ArrayBuffer)).toString());
    } else bodies.push(String(body));
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init?: { body?: unknown }) => {
      record(url, init?.body);
      return new Response('{}', { status: 200 });
    }),
  );
  let opened = '';
  vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(
    (_method: string, url: string | URL) => {
      opened = String(url);
    },
  );
  vi.spyOn(XMLHttpRequest.prototype, 'send').mockImplementation((body) =>
    record(opened, body),
  );
  Object.defineProperty(navigator, 'sendBeacon', {
    value: (url: string, body: unknown) => (record(url, body), true),
    configurable: true,
  });
  history.replaceState({}, '', '/contacts/abc?q=jane');
  Object.defineProperty(document, 'title', {
    value: 'Jane Doe',
    configurable: true,
  });
  const scriptsBefore = document.querySelectorAll('script').length;

  const client = await import('./client');
  client.identify('u1', 'admin');
  client.pageview('/contacts/abc', { id: 'abc' });
  const error = new Error('Jane Doe');
  error.stack =
    'Error: Jane Doe\n    at f (http://localhost:3000/contacts/abc?q=jane:1:2)';
  client.reportError(error, { digest: 'd1' });
  await client.loadSdk();
  await vi.advanceTimersByTimeAsync(10_000);
  vi.useRealTimers();
  await vi.waitFor(() => expect(bodies.join('')).toContain('$exception'));

  expect(urls.length).toBeGreaterThan(0);
  expect(urls.every((u) => u.startsWith('/cf-ingest'))).toBe(true);
  expect(document.querySelectorAll('script')).toHaveLength(scriptsBefore);
  const text = bodies.join('\n');
  expect(text).toContain('"route":"/contacts/[id]"');
  expect(text).toContain('"$exception"');
  for (const leak of [
    'contacts/abc',
    'q=jane',
    'Jane Doe',
    '"$current_url"',
    '"$pathname"',
    '"$referrer"',
    '"title"',
    '"$raw_user_agent"',
  ])
    expect(text).not.toContain(leak);
});
