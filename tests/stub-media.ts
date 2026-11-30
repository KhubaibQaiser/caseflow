import { vi } from 'vitest';

// jsdom has no matchMedia. A list that never changes is all most tests need, so the change listeners do nothing.
export const mediaQueryList = (query: string, matches: boolean) =>
  ({
    matches,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }) as unknown as MediaQueryList;

/** Stubs `matchMedia`: every query gets `rule`, or, given a function, that function's answer for its query. */
export function stubMedia(rule: boolean | ((query: string) => boolean)) {
  vi.stubGlobal('matchMedia', (query: string) =>
    mediaQueryList(query, typeof rule === 'function' ? rule(query) : rule),
  );
}
