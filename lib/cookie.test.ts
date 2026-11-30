import { describe, expect, it } from 'vitest';

import { FILTERS_OPEN_COOKIE, TZ_COOKIE, cookieString } from './cookie';

describe('cookieString', () => {
  it('writes the filters cookie as it always has', () => {
    expect(cookieString(FILTERS_OPEN_COOKIE, 1)).toBe(
      'filters_open=1; path=/; max-age=31536000; samesite=lax',
    );
  });

  it('writes the time zone cookie, with secure on https', () => {
    const zone = encodeURIComponent('America/New_York');
    expect(cookieString(TZ_COOKIE, zone)).toBe(
      'tz=America%2FNew_York; path=/; max-age=31536000; samesite=lax',
    );
    expect(cookieString(TZ_COOKIE, zone, { secure: true })).toBe(
      'tz=America%2FNew_York; path=/; max-age=31536000; samesite=lax; secure',
    );
  });

  it('writes the theme cookie with title-case attributes', () => {
    expect(cookieString('theme', 'dark', { titled: true })).toBe(
      'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax',
    );
    expect(cookieString('theme', 'dark', { titled: true, secure: true })).toBe(
      'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
    );
  });
});
