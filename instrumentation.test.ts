import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setClientForTest, type ServerClient } from '@/lib/analytics/server';
import { consoleSink, logger, setLogSink } from '@/lib/logger';

import { onRequestError, register } from './instrumentation';

vi.mock('next/headers', () => ({ headers: vi.fn() }));

let client: ReturnType<typeof fakeClient>;

function fakeClient() {
  return {
    captureImmediate: vi.fn<ServerClient['captureImmediate']>(async () => {}),
    captureExceptionImmediate: vi.fn<ServerClient['captureExceptionImmediate']>(
      async () => {},
    ),
  } satisfies ServerClient;
}

beforeEach(() => {
  client = fakeClient();
  setClientForTest(client);
  vi.stubEnv('NEXT_RUNTIME', 'nodejs');
});

afterEach(() => {
  setClientForTest(null);
  setLogSink(consoleSink);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('register', () => {
  it('installs nothing and writes one console line when reporting is off', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', '');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await register();
    expect(info).toHaveBeenCalledTimes(1);
    logger.error('op', new Error('x'));
    expect(error).toHaveBeenCalledTimes(1);
    expect(client.captureExceptionImmediate).not.toHaveBeenCalled();
  });

  it('keeps the console sink and adds PostHog when a token is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await register();
    logger.error('op', new Error('x'));
    expect(error).toHaveBeenCalledTimes(1);
    await vi.waitFor(() =>
      expect(client.captureExceptionImmediate).toHaveBeenCalledTimes(1),
    );
  });

  it('does nothing in the edge runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await register();
    expect(info).not.toHaveBeenCalled();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.error('op', new Error('x'));
    expect(client.captureExceptionImmediate).not.toHaveBeenCalled();
  });
});

describe('onRequestError', () => {
  const request = {
    path: '/contacts/123?q=Maria%20Lopez',
    method: 'POST',
    headers: { cookie: 'sb=secret', 'user-agent': 'ua' },
  };

  it('reports the route pattern and method, never the path, query or headers', async () => {
    await onRequestError(new Error('x'), request, {
      routerKind: 'App Router',
      routePath: '/contacts/[id]',
      routeType: 'render',
    } as never);
    expect(client.captureExceptionImmediate).toHaveBeenCalledTimes(1);
    const sent = JSON.stringify(client.captureExceptionImmediate.mock.calls);
    expect(sent).toContain('/contacts/[id]');
    expect(sent).not.toMatch(/secret|Maria|123/);
  });

  it('does nothing in the edge runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    await onRequestError(new Error('x'), request, {
      routerKind: 'App Router',
      routePath: '/x',
      routeType: 'render',
    } as never);
    expect(client.captureExceptionImmediate).not.toHaveBeenCalled();
  });
});
