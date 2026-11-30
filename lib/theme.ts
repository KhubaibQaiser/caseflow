import { z } from 'zod';

import { THEME_COOKIE, cookieString } from './cookie';
import type { Theme } from './theme-label';

export const ThemeSchema = z.enum(['system', 'light', 'dark']);
export type { Theme } from './theme-label';

export { THEME_COOKIE };

/** Anything that is not a known theme is System. */
export function parseTheme(raw: unknown): Theme {
  const r = ThemeSchema.safeParse(raw);
  return r.success ? r.data : 'system';
}

/** The `data-theme` attribute value: none for System, so CSS prefers-color-scheme decides. */
export const themeAttr = (t: Theme) => (t === 'system' ? undefined : t);

/** The Set-Cookie-style string for document.cookie. Throws on a value outside the schema. */
export function themeCookie(theme: Theme, secure: boolean): string {
  const v = ThemeSchema.parse(theme);
  return cookieString(THEME_COOKIE, v, { secure, titled: true });
}

export { themeLabel } from './theme-label';
