// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { consoleSink, setLogSink } from '@/lib/logger';

beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  setLogSink(consoleSink);
});

it('installs nothing and queues nothing when reporting is off', async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', '');
  const add = vi.spyOn(window, 'addEventListener');
  await import('./instrumentation-client');
  expect(add).not.toHaveBeenCalled();
});

it('reports an error and an unhandled rejection that happen before the SDK loads', async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  const client = await import('@/lib/analytics/client');
  const captureException = vi.fn();
  client.setSdkLoader(async () => ({
    init: vi.fn(),
    capture: vi.fn(),
    captureException,
    identify: vi.fn(),
    reset: vi.fn(),
  }));
  await import('./instrumentation-client');

  window.dispatchEvent(
    new ErrorEvent('error', {
      error: new RangeError('Jane Doe'),
      message: 'x',
    }),
  );
  const rejection = new Event('unhandledrejection');
  Object.assign(rejection, { reason: new TypeError('jane@example.com') });
  window.dispatchEvent(rejection);
  expect(captureException).not.toHaveBeenCalled();

  await client.loadSdk();

  expect(
    captureException.mock.calls.map(([e, p]) => [e.name, e.message, p]),
  ).toEqual([
    ['RangeError', 'RangeError', { operation: 'onerror' }],
    ['TypeError', 'TypeError', { operation: 'onunhandledrejection' }],
  ]);
});

it('sends a logged error to the browser sink after the console sink', async () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const client = await import('@/lib/analytics/client');
  const captureException = vi.fn();
  client.setSdkLoader(async () => ({
    init: vi.fn(),
    capture: vi.fn(),
    captureException,
    identify: vi.fn(),
    reset: vi.fn(),
  }));
  await import('./instrumentation-client');
  const { logger } = await import('@/lib/logger');
  logger.error('render page', new Error('Jane'), { digest: 'd1' });
  await client.loadSdk();
  expect(error).toHaveBeenCalled();
  expect(captureException).toHaveBeenCalledTimes(1);
});

async function installed() {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  const client = await import('@/lib/analytics/client');
  const captureException = vi.fn();
  client.setSdkLoader(async () => ({
    init: vi.fn(),
    capture: vi.fn(),
    captureException,
    identify: vi.fn(),
    reset: vi.fn(),
  }));
  await import('./instrumentation-client');
  return { client, captureException };
}

const sent = (captureException: ReturnType<typeof vi.fn>) =>
  captureException.mock.calls.map(([e]) => [e.name, e.message]);

function reject(reason: unknown) {
  const event = new Event('unhandledrejection');
  Object.assign(event, { reason });
  window.dispatchEvent(event);
}

it('reports a cross-origin "Script error." that has no error object', async () => {
  const { client, captureException } = await installed();
  window.dispatchEvent(
    new ErrorEvent('error', { error: null, message: 'Script error.' }),
  );
  await client.loadSdk();
  expect(sent(captureException)).toEqual([['Error', 'Error']]);
});

it('reports a rejection whose reason is a string, without the string', async () => {
  const { client, captureException } = await installed();
  reject('Jane Doe <jane@example.com>');
  await client.loadSdk();
  expect(sent(captureException)).toEqual([
    ['NonErrorThrown', 'NonErrorThrown'],
  ]);
});

it('reports a rejection whose reason is a plain object, without its fields', async () => {
  const { client, captureException } = await installed();
  reject({ name: 'Jane', email: 'jane@example.com' });
  await client.loadSdk();
  expect(sent(captureException)).toEqual([['UnknownError', 'UnknownError']]);
  expect(JSON.stringify(captureException.mock.calls)).not.toContain('jane');
});
