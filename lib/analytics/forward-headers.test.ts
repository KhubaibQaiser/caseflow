import { describe, expect, it } from 'vitest';
import { forwardHeaders } from './forward-headers';

describe('forwardHeaders', () => {
  it('keeps only the allowlisted headers', () => {
    const out = forwardHeaders(
      new Headers({
        'Content-Type': 'application/json',
        'content-encoding': 'gzip',
        'USER-AGENT': 'test-agent',
        Accept: '*/*',
        'Accept-Encoding': 'gzip',
        Cookie: 'sb-x-auth-token=secret',
        Authorization: 'Bearer secret',
        Referer: 'http://localhost:3000/contacts/1?q=ana',
        Origin: 'http://localhost:3000',
        'Accept-Language': 'en',
        'X-Custom': 'nope',
      }),
    );
    expect([...out.keys()].sort()).toEqual([
      'accept',
      'accept-encoding',
      'content-encoding',
      'content-type',
      'user-agent',
    ]);
    expect(out.get('content-type')).toBe('application/json');
  });

  it('drops a visitor-sent X-Forwarded-For', () => {
    const out = forwardHeaders(new Headers({ 'x-forwarded-for': '1.2.3.4' }));
    expect(out.has('x-forwarded-for')).toBe(false);
  });

  it('sets X-Forwarded-For from x-real-ip, ignoring the visitor value', () => {
    const out = forwardHeaders(
      new Headers({ 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '9.9.9.9' }),
    );
    expect(out.get('x-forwarded-for')).toBe('9.9.9.9');
    expect(out.has('x-real-ip')).toBe(false);
  });
});
