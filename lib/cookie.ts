export const THEME_COOKIE = 'theme';
export const TZ_COOKIE = 'tz';
export const FILTERS_OPEN_COOKIE = 'filters_open';

export const ONE_YEAR = 60 * 60 * 24 * 365;

/** A one-year, Lax, site-wide cookie as a `document.cookie` string. */
export function cookieString(
  name: string,
  value: string | number,
  { secure = false } = {},
): string {
  return `${name}=${value}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure ? '; Secure' : ''}`;
}
