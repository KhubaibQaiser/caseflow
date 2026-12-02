import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NoProfileError } from '@/lib/auth/viewer';
import { DataError } from '@/lib/data/supabase';
import { consoleSink, logger, setLogSink } from '@/lib/logger';

import { SERVER_HOST } from './config';
import {
  createClient,
  reportServerError,
  requestInfo,
  serverSink,
  setClientFactoryForTest,
  setClientForTest,
  trackServer,
  type ServerClient,
} from './server';

const headersMock = vi.hoisted(() => vi.fn());
vi.mock('next/headers', () => ({ headers: headersMock }));

const afterMock = vi.hoisted(() => vi.fn());
vi.mock('next/server', () => ({ after: afterMock }));

// What Next's `after` throws when called outside a request scope (node_modules/next/dist/server/after/after.js).
const outsideScope = () => {
  throw new Error('`after` was called outside a request scope. Read more: x');
};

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
  afterMock.mockReset();
  afterMock.mockImplementation(outsideScope);
});

afterEach(() => {
  setClientForTest(null);
  setClientFactoryForTest(null);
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
    expect(client.captureImmediate.mock.calls[0]?.[0]).toEqual({
      event: 'warning_logged',
      properties: { operation: 'contacts.refresh', $geoip_disable: true },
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

describe('serverSink and after()', () => {
  it.each([
    ['error', () => serverSink.error('op', new Error('x'))],
    ['warn', () => serverSink.warn('op', new Error('x'))],
  ])(
    '%s hands its send to after() inside a request scope',
    async (_n, call) => {
      afterMock.mockImplementation(() => {});
      call();
      expect(afterMock).toHaveBeenCalledTimes(1);
      const handed = afterMock.mock.calls[0]?.[0];
      expect(handed).toBeInstanceOf(Promise);
      await handed;
      expect(
        client.captureImmediate.mock.calls.length +
          client.captureExceptionImmediate.mock.calls.length,
      ).toBe(1);
    },
  );

  it('still sends, and does not throw, outside a request scope', async () => {
    expect(() => serverSink.error('op', new Error('x'))).not.toThrow();
    await vi.waitFor(() =>
      expect(client.captureExceptionImmediate).toHaveBeenCalledTimes(1),
    );
  });

  it.each([
    ['error', () => serverSink.error('op', new Error('x'))],
    ['warn', () => serverSink.warn('op', new Error('x'))],
  ])(
    '%s does not throw when after() fails for another reason, still sends, and logs the name once',
    async (_n, call) => {
      afterMock.mockImplementation(() => {
        throw new TypeError('after is broken for Maria Lopez');
      });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(call).not.toThrow();
      await vi.waitFor(() =>
        expect(
          client.captureImmediate.mock.calls.length +
            client.captureExceptionImmediate.mock.calls.length,
        ).toBe(1),
      );
      expect(log).toHaveBeenCalledTimes(1);
      expect(String(log.mock.calls[0]?.[0])).toContain('TypeError');
      expect(JSON.stringify(log.mock.calls)).not.toContain('Maria');
    },
  );

  it('logs nothing for the expected outside-scope error', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    serverSink.error('op', new Error('x'));
    expect(log).not.toHaveBeenCalled();
  });
});

describe('client construction', () => {
  class Recorder {
    static calls: unknown[][] = [];
    constructor(...args: unknown[]) {
      Recorder.calls.push(args);
    }
    captureImmediate = async () => {};
    captureExceptionImmediate = async () => {};
  }

  it('bounds a send to about two seconds with no retries, straight to the US host', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    Recorder.calls = [];
    await createClient(Recorder);
    expect(Recorder.calls).toEqual([
      [
        'phc_test',
        { host: SERVER_HOST, requestTimeout: 2000, captureMaxRetries: 0 },
      ],
    ]);
  });

  it('creates one client for concurrent first sends', async () => {
    setClientForTest(null);
    const factory = vi.fn(async () => client);
    setClientFactoryForTest(factory);
    await Promise.all([
      trackServer('edit_conflict_shown', {}, null, noRequest),
      trackServer('edit_conflict_shown', {}, null, noRequest),
    ]);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(client.captureImmediate).toHaveBeenCalledTimes(2);
  });

  it('retries creation on a later send after it failed once', async () => {
    setClientForTest(null);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const factory = vi
      .fn<() => Promise<ServerClient>>()
      .mockRejectedValueOnce(new Error('import failed'))
      .mockResolvedValue(client);
    setClientFactoryForTest(factory);
    await trackServer('edit_conflict_shown', {}, null, noRequest);
    expect(client.captureImmediate).not.toHaveBeenCalled();
    await trackServer('edit_conflict_shown', {}, null, noRequest);
    expect(client.captureImmediate).toHaveBeenCalledTimes(1);
  });
});

describe('what reaches the client', () => {
  it('carries no extra error fields, cause text or message', async () => {
    await reportServerError(
      Object.assign(new Error('Maria Lopez'), {
        email: 'a@b.c',
        cause: new Error('inner secret'),
      }),
      where,
      null,
    );
    const [sent, options] = firstException();
    expect(Object.keys(sent)).not.toContain('email');
    expect(sent.cause).toBeUndefined();
    expect(JSON.stringify([sent.message, sent.stack, options])).not.toMatch(
      /Maria|a@b\.c|inner secret/,
    );
  });

  it('drops the message of a spoofed NoProfileError and keeps a real one', async () => {
    await reportServerError(new NoProfileError('no profile'), where, null);
    await reportServerError(
      Object.assign(new Error('Maria Lopez'), { name: 'NoProfileError' }),
      where,
      null,
    );
    const [real, spoofed] = client.captureExceptionImmediate.mock.calls.map(
      (c) => c[0] as Error,
    );
    expect(real?.message).toBe('no profile');
    expect(JSON.stringify([spoofed?.message, spoofed?.stack])).not.toContain(
      'Maria',
    );
  });

  it('gives a null user agent when it is longer than 512 characters', async () => {
    headersMock.mockResolvedValue(
      new Headers({ 'user-agent': 'a'.repeat(513) }),
    );
    expect((await requestInfo()).userAgent).toBeNull();
  });
});
