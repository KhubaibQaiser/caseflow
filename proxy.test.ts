import { NextRequest } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type SetAll = (
  c: { name: string; value: string; options: object }[],
  headers: Record<string, string>,
) => void;
let claims: { sub: string } | null = null;
let refresh = false;
vi.mock('@supabase/ssr', () => ({
  createServerClient: (
    _url: string,
    _key: string,
    opts: { cookies: { setAll: SetAll }; cookieOptions?: object },
  ) => ({
    auth: {
      getClaims: async () => {
        // A refresh (or a clear) hands back cookies plus cache headers.
        if (refresh)
          opts.cookies.setAll(
            [
              {
                name: 'sb-x-auth-token',
                value: 'fresh',
                // @supabase/ssr merges cookieOptions into every cookie it sets.
                options: { ...opts.cookieOptions },
              },
            ],
            { 'Cache-Control': 'private, no-store' },
          );
        return { data: claims ? { claims } : null };
      },
    },
  }),
}));

import { INGEST_PATH } from '@/lib/analytics/config';
import { config, proxy } from './proxy';

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });
const loc = (r: Response) => r.headers.get('location');

beforeEach(() => {
  claims = null;
  refresh = false;
  vi.unstubAllEnvs();
  vi.stubEnv('SUPABASE_URL', 'http://127.0.0.1:54321');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key');
});

describe('session cookie attributes', () => {
  const setCookie = async () => {
    claims = { sub: 'u1' };
    refresh = true;
    return (await proxy(req('/contacts'))).headers.get('set-cookie') ?? '';
  };

  it('are HttpOnly and SameSite=Lax, not Secure outside production', async () => {
    const c = await setCookie();
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=lax/i);
    expect(c).not.toMatch(/Secure/i);
  });

  it('are Secure in production', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(await setCookie()).toMatch(/Secure/i);
  });
});

describe('proxy', () => {
  it('redirects anonymous requests to /login with next', async () => {
    const r = await proxy(req('/contacts?q=ana'));
    expect(loc(r)).toBe(
      'http://localhost:3000/login?next=%2Fcontacts%3Fq%3Dana',
    );
  });

  it('adds reason=expired when an sb- cookie exists but the session is dead', async () => {
    const r = await proxy(req('/pipeline', 'sb-x-auth-token=stale'));
    expect(loc(r)).toBe(
      'http://localhost:3000/login?next=%2Fpipeline&reason=expired',
    );
  });

  it('lets an anonymous Server Action through so it can answer unauthorized', async () => {
    const r = await proxy(
      new NextRequest('http://localhost:3000/contacts/new', {
        method: 'POST',
        headers: { 'next-action': 'abc', cookie: 'sb-x-auth-token=dead' },
      }),
    );
    expect(r.status).toBe(200);
    expect(loc(r)).toBeNull();
  });

  it('still redirects a GET that merely carries a next-action header', async () => {
    const r = await proxy(
      new NextRequest('http://localhost:3000/dev/auth', {
        headers: { 'next-action': 'abc', cookie: 'sb-x-auth-token=dead' },
      }),
    );
    expect(r.status).toBe(307);
    expect(loc(r)).toContain('/login?next=%2Fdev%2Fauth');
  });

  it('lets anonymous users reach /login', async () => {
    const r = await proxy(req('/login'));
    expect(loc(r)).toBeNull();
  });

  it('sends a signed-in user from /login to /contacts', async () => {
    claims = { sub: 'u1' };
    expect(loc(await proxy(req('/login')))).toBe(
      'http://localhost:3000/contacts',
    );
  });

  it('passes a signed-in user through', async () => {
    claims = { sub: 'u1' };
    expect(loc(await proxy(req('/contacts')))).toBeNull();
  });

  it('404s /dev/* in any production build (preview too) unless the e2e flag is set', async () => {
    claims = { sub: 'u1' };
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect((await proxy(req('/dev/components'))).status).toBe(404);
    vi.stubEnv('E2E_DEV_ROUTES', '1');
    expect((await proxy(req('/dev/components'))).status).toBe(200);
  });

  it('matches /dev exactly, not /devices', async () => {
    claims = { sub: 'u1' };
    vi.stubEnv('NODE_ENV', 'production');
    expect((await proxy(req('/dev'))).status).toBe(404);
    expect((await proxy(req('/devices'))).status).toBe(200);
  });

  it('passes refreshed cookies and no-store onto the response', async () => {
    claims = { sub: 'u1' };
    refresh = true;
    const r = await proxy(req('/contacts'));
    expect(r.cookies.get('sb-x-auth-token')?.value).toBe('fresh');
    expect(r.headers.get('cache-control')).toBe('private, no-store');
  });

  it('carries cookies and no-store onto redirects', async () => {
    refresh = true;
    const r = await proxy(req('/contacts', 'sb-x-auth-token=stale'));
    expect(loc(r)).toContain('/login');
    expect(r.cookies.get('sb-x-auth-token')?.value).toBe('fresh');
    expect(r.headers.get('cache-control')).toBe('private, no-store');
  });

  it('only encodes next, even for //evil.com (T10 safeNext must reject it)', async () => {
    const r = await proxy(req('//evil.com'));
    expect(loc(r)).toBe('http://localhost:3000/login?next=%2F%2Fevil.com');
  });
});

describe('proxy with AUTH_ENFORCED=false', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_ENFORCED', 'false');
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', '');
  });

  it('passes anonymous requests through, even without Supabase env', async () => {
    const r = await proxy(req('/contacts'));
    expect(r.status).toBe(200);
    expect(loc(r)).toBeNull();
  });

  it('does not bounce a signed-in user away from /login', async () => {
    claims = { sub: 'u1' };
    expect(loc(await proxy(req('/login')))).toBeNull();
  });

  it('still 404s /dev/* in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await proxy(req('/dev/components'))).status).toBe(404);
  });
});

describe('Content-Security-Policy', () => {
  const csp = (r: Response) => r.headers.get('content-security-policy') ?? '';
  const nonceOf = (r: Response) => /'nonce-([^']+)'/.exec(csp(r))?.[1];

  it('is set on a normal response, with a fresh nonce each time', async () => {
    claims = { sub: 'u1' };
    const a = await proxy(req('/contacts'));
    const b = await proxy(req('/contacts'));
    expect(csp(a)).toContain("script-src 'self' 'nonce-");
    expect(nonceOf(a)).toBeTruthy();
    expect(nonceOf(a)).not.toBe(nonceOf(b));
  });

  it('is set on the sign-in redirect', async () => {
    const r = await proxy(req('/contacts'));
    expect(r.status).toBe(307);
    expect(csp(r)).toContain("default-src 'self'");
  });

  it('is set on /login and on the /dev 404 in production', async () => {
    expect(csp(await proxy(req('/login')))).toContain("object-src 'none'");
    claims = { sub: 'u1' };
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NODE_ENV', 'production');
    const r = await proxy(req('/dev/components'));
    expect(r.status).toBe(404);
    expect(csp(r)).toContain('upgrade-insecure-requests');
  });

  it('is set when auth is not enforced', async () => {
    vi.stubEnv('AUTH_ENFORCED', 'false');
    expect(csp(await proxy(req('/contacts')))).toContain("base-uri 'self'");
  });

  it('forwards the nonce to Next on the request', async () => {
    claims = { sub: 'u1' };
    const r = await proxy(req('/contacts'));
    const fwd = r.headers.get('x-middleware-request-content-security-policy');
    expect(fwd).toBe(csp(r));
  });
});

describe('analytics transport', () => {
  const ingest = `${INGEST_PATH}/e/`;
  const capture = () =>
    new NextRequest(`http://localhost:3000${ingest}`, {
      method: 'POST',
      headers: {
        cookie: 'sb-x-auth-token=stale',
        authorization: 'Bearer secret',
        'content-type': 'application/json',
      },
    });
  const sent = (r: Response, name: string) =>
    r.headers.get(`x-middleware-request-${name}`);

  it('matcher covers the whole ingest path, including .js files', () => {
    const matches = (url: string) =>
      unstable_doesMiddlewareMatch({ config, url });
    expect(matches(ingest)).toBe(true);
    expect(matches(`${INGEST_PATH}/flags/`)).toBe(true);
    expect(matches(`${INGEST_PATH}/static/array.js`)).toBe(true);
    expect(matches('/contacts')).toBe(true);
    expect(matches('/_next/static/x.js')).toBe(false);
    expect(matches('/favicon.ico')).toBe(false);
  });

  it('passes a capture request through, cleaned, with no sign-in and no CSP', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    const r = await proxy(capture());
    expect(loc(r)).toBeNull();
    expect(r.headers.has('content-security-policy')).toBe(false);
    expect(sent(r, 'cookie')).toBeNull();
    expect(sent(r, 'authorization')).toBeNull();
    expect(sent(r, 'content-type')).toBe('application/json');
  });

  it('is off with no token: the same request is sent to /login', async () => {
    expect(loc(await proxy(capture()))).toContain('/login');
  });

  it('keeps the 308 for trailing slashes outside the ingest path', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    const r = await proxy(req('/contacts/?q=ana'));
    expect(r.status).toBe(308);
    expect(loc(r)).toBe('http://localhost:3000/contacts?q=ana');
    expect((await proxy(req('/'))).status).not.toBe(308);
    expect((await proxy(capture())).status).not.toBe(308);
  });

  it('leaves trailing slashes to Next with no token', async () => {
    const r = await proxy(req('/contacts/'));
    expect(r.status).toBe(307);
    expect(loc(r)).toContain('/login');
  });
});

describe('analytics transport: path variants', () => {
  const sent = (r: Response, name: string) =>
    r.headers.get(`x-middleware-request-${name}`);
  const withSession = (path: string, init: { method?: string } = {}) =>
    new NextRequest(`http://localhost:3000${path}`, {
      ...init,
      headers: {
        cookie: 'sb-x-auth-token=stale',
        authorization: 'Bearer secret',
      },
    });

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('the matcher covers case variants, so a .js asset path cannot skip the proxy', () => {
    const matches = (url: string) =>
      unstable_doesMiddlewareMatch({ config, url });
    expect(matches('/CF-INGEST/static/array.js')).toBe(true);
    expect(matches('/Cf-Ingest/e/')).toBe(true);
    expect(matches('/cf-ingest')).toBe(true);
  });

  it.each([
    '/CF-INGEST/e',
    '/Cf-Ingest/e/',
    '/CF-INGEST/static/array.js',
    '/cf-ingest',
    '/cf-ingest/',
  ])('cleans %s like the lower-case path', async (path) => {
    const r = await proxy(withSession(path));
    expect(loc(r)).toBeNull();
    expect(r.status).toBe(200);
    expect(r.headers.has('content-security-policy')).toBe(false);
    expect(sent(r, 'cookie')).toBeNull();
    expect(sent(r, 'authorization')).toBeNull();
  });

  it.each(['/cf-ingestx/e', '/%63f-ingest/e', '/cf-ingest%2Fe'])(
    'treats %s as an ordinary app path',
    async (path) => {
      const r = await proxy(withSession(path));
      expect(loc(r)).toContain('/login');
    },
  );

  it('redirects /cf-ingestx/ like any other slash path', async () => {
    const r = await proxy(req('/cf-ingestx/'));
    expect(r.status).toBe(308);
    expect(loc(r)).toBe('http://localhost:3000/cf-ingestx');
  });
});

describe('trailing-slash redirect', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('handles a deeper path', async () => {
    const r = await proxy(req('/contacts/1/'));
    expect(r.status).toBe(308);
    expect(loc(r)).toBe('http://localhost:3000/contacts/1');
  });

  it('redirects a Server Action POST too, as Next does by default (308 keeps the method)', async () => {
    const r = await proxy(
      new NextRequest('http://localhost:3000/contacts/new/', {
        method: 'POST',
        headers: { 'next-action': 'abc' },
      }),
    );
    expect(r.status).toBe(308);
    expect(loc(r)).toBe('http://localhost:3000/contacts/new');
  });

  it.each(['//evil.example/', '/\\evil.example/'])(
    'never leaves the origin for %s',
    async (path) => {
      const r = await proxy(req(path));
      const location = loc(r);
      if (location !== null)
        expect(new URL(location).origin).toBe('http://localhost:3000');
    },
  );
});
