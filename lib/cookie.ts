export const THEME_COOKIE = 'theme';
export const TZ_COOKIE = 'tz';
export const FILTERS_OPEN_COOKIE = 'filters_open';

export const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * A one-year, Lax, site-wide cookie as a `document.cookie` string. `titled` spells the attributes
 * `Path`, `Max-Age`, `SameSite`, `Secure` (the theme cookie's spelling); otherwise they are lower case.
 */
export function cookieString(
  name: string,
  value: string | number,
  { secure = false, titled = false } = {},
): string {
  const [path, maxAge, sameSite, flag] = titled
    ? ['Path', 'Max-Age', 'SameSite', 'Secure']
    : ['path', 'max-age', 'samesite', 'secure'];
  return `${name}=${value}; ${path}=/; ${maxAge}=${ONE_YEAR}; ${sameSite}=${titled ? 'Lax' : 'lax'}${secure ? `; ${flag}` : ''}`;
}
