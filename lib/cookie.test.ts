import { describe, expect, it } from 'vitest';

import {
  FILTERS_OPEN_COOKIE,
  THEME_COOKIE,
  TZ_COOKIE,
  cookieString,
} from './cookie';

describe('cookieString', () => {
  it('writes the filters cookie', () => {
    expect(cookieString(FILTERS_OPEN_COOKIE, 1)).toBe(
      'filters_open=1; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });

  it('writes the time zone cookie, with Secure on https', () => {
    const zone = encodeURIComponent('America/New_York');
    expect(cookieString(TZ_COOKIE, zone)).toBe(
      'tz=America%2FNew_York; Path=/; Max-Age=31536000; SameSite=Lax',
    );
    expect(cookieString(TZ_COOKIE, zone, { secure: true })).toBe(
      'tz=America%2FNew_York; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
    );
  });

  it('writes the theme cookie', () => {
    expect(cookieString(THEME_COOKIE, 'dark')).toBe(
      'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });
});
