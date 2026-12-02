import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DataError } from '@/lib/data/supabase';
import { consoleSink, logger, setLogSink } from '@/lib/logger';

import {
  reportServerError,
  requestInfo,
  serverSink,
  setClientForTest,
  trackServer,
  type ServerClient,
} from './server';

const headersMock = vi.hoisted(() => vi.fn());
vi.mock('next/headers', () => ({ headers: headersMock }));

const where = {
  routePath: '/contacts/[id]',
  routeType: 'render',
  method: 'GET',
};
const who = { userId: 'user-1', role: 'admin' } as const;
const noRequest = { userAgent: null, country: null };

function fakeClient() {
  return {
    captureImmediate: vi.fn<ServerClient['captureImmediate']>(async () => {}),
    captureExceptionImmediate: vi.fn<ServerClient['captureExceptionImmediate']>(
      async () => {},
    ),
  } satisfies ServerClient;
}

let client: ReturnType<typeof fakeClient>;

function firstException() {
  const call = client.captureExceptionImmediate.mock.calls[0];
  if (!call) throw new Error('no exception was sent');
  const [error, options = {}] = call;
  return [error as Error, options] as const;
}

beforeEach(() => {
  client = fakeClient();
  setClientForTest(client);
});

afterEach(() => {
  setClientForTest(null);
  setLogSink(consoleSink);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('reportServerError', () => {
  it('sends one exception with the message scrubbed and the route properties', async () => {
    await reportServerError(new Error('bad input "Maria Lopez"'), where, null);
    expect(client.captureExceptionImmediate).toHaveBeenCalledTimes(1);
    const [sent, options] = firstException();
    expect(sent.message).toBe('Error');
    expect(JSON.stringify([sent.message, sent.stack])).not.toContain('Maria');
    expect(options.properties).toMatchObject({
      runtime: 'server',
      routePath: '/contacts/[id]',
      routeType: 'render',
      method: 'GET',
      $geoip_disable: true,
    });
    expect(options.distinctId).toBeUndefined();
  });

  it('attaches the user id and role only, when there is a viewer', async () => {
    await reportServerError(new Error('x'), where, who);
    const [, options] = firstException();
    expect(options.distinctId).toBe('user-1');
    expect(options.properties?.$set).toEqual({ role: 'admin' });
  });

  it('keeps the message of a real DataError and drops it for a spoofed name', async () => {
    await reportServerError(
      new DataError('Update contact failed'),
      where,
      null,
    );
    await reportServerError(
      Object.assign(new Error('Maria Lopez'), { name: 'DataError' }),
      where,
      null,
    );
    const [real, spoofed] = client.captureExceptionImmediate.mock.calls.map(
      (c) => c[0] as Error,
    );
    expect(real?.message).toBe('Update contact failed');
    expect(JSON.stringify([spoofed?.message, spoofed?.stack])).not.toContain(
      'Maria',
    );
  });
});

describe('serverSink', () => {
  it('error sends an exception with the operation and clean context', async () => {
    serverSink.error('contacts.update', new Error('x'), {
      contactId: 'c-1',
      note: 'has spaces so dropped',
    });
    await vi.waitFor(() =>
      expect(client.captureExceptionImmediate).toHaveBeenCalledTimes(1),
    );
    const [, options] = firstException();
    expect(options.properties).toMatchObject({
      operation: 'contacts.update',
      runtime: 'server',
      contactId: 'c-1',
    });
    expect(options.properties).not.toHaveProperty('note');
  });

  it('warn sends warning_logged and not an exception', async () => {
    serverSink.warn('contacts.refresh', new Error('x'));
    await vi.waitFor(() => expect(client.captureImmediate).toHaveBeenCalled());
    expect(client.captureExceptionImmediate).not.toHaveBeenCalled();
    expect(client.captureImmediate.mock.calls[0]?.[0]).toMatchObject({
      event: 'warning_logged',
      properties: { operation: 'contacts.refresh' },
    });
  });
});

describe('trackServer', () => {
  it('sends the event with browser and country properties and no geoip lookup', async () => {
    await trackServer(
      'contact_created',
      { status: 'lead', hasEmail: true, hasPhone: false, hasFollowUp: true },
      who,
      { userAgent: 'Mozilla/5.0 test', country: 'PK' },
    );
    expect(client.captureImmediate).toHaveBeenCalledWith({
      distinctId: 'user-1',
      event: 'contact_created',
      properties: {
        status: 'lead',
        hasEmail: true,
        hasPhone: false,
        hasFollowUp: true,
        $raw_user_agent: 'Mozilla/5.0 test',
        $geoip_country_code: 'PK',
        $geoip_disable: true,
        $set: { role: 'admin' },
      },
    });
  });

  it('omits null request values and sends no person without a viewer', async () => {
    await trackServer('edit_conflict_shown', {}, null, noRequest);
    const sent = client.captureImmediate.mock.calls[0]?.[0];
    if (!sent) throw new Error('nothing sent');
    expect(sent.distinctId).toBeUndefined();
    expect(sent.properties).toEqual({ $geoip_disable: true });
  });
});

describe('never rejects', () => {
  const boom = () => {
    throw new Error('network says "Maria Lopez"');
  };

  it.each([
    ['throws', boom],
    [
      'rejects',
      async () => Promise.reject(new Error('network says "Maria Lopez"')),
    ],
  ])('when the client %s', async (_label, impl) => {
    client.captureImmediate.mockImplementation(impl);
    client.captureExceptionImmediate.mockImplementation(impl);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      trackServer('edit_conflict_shown', {}, null, noRequest),
    ).resolves.toBeUndefined();
    await expect(
      reportServerError(new Error('x'), where, null),
    ).resolves.toBeUndefined();
    expect(() => serverSink.error('op', new Error('x'))).not.toThrow();
    expect(() => serverSink.warn('op', new Error('x'))).not.toThrow();
    await vi.waitFor(() => expect(log).toHaveBeenCalledTimes(4));
    expect(JSON.stringify(log.mock.calls)).not.toContain('Maria');
  });

  it('does nothing when reporting is off and no client exists', async () => {
    setClientForTest(null);
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', '');
    await expect(
      trackServer('edit_conflict_shown', {}, null, noRequest),
    ).resolves.toBeUndefined();
  });
});

describe('requestInfo', () => {
  it('reads only the user agent and the Vercel country header', async () => {
    headersMock.mockResolvedValue(
      new Headers({
        'user-agent': 'Mozilla/5.0 test',
        'x-vercel-ip-country': 'PK',
        cookie: 'sb=secret',
      }),
    );
    expect(await requestInfo()).toEqual({
      userAgent: 'Mozilla/5.0 test',
      country: 'PK',
    });
  });

  it('gives null for a missing user agent and a malformed country', async () => {
    headersMock.mockResolvedValue(
      new Headers({ 'x-vercel-ip-country': 'x y' }),
    );
    expect(await requestInfo()).toEqual({ userAgent: null, country: null });
  });
});

describe('logger integration', () => {
  it('is untouched until register installs the sink', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.error('op', new Error('x'));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(client.captureExceptionImmediate).not.toHaveBeenCalled();
  });
});
