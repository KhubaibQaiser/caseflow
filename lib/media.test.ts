import { describe, expect, it } from 'vitest';

import {
  MEDIA_DARK,
  MEDIA_DESKTOP,
  MEDIA_REDUCED_MOTION,
  MEDIA_WIDE,
} from './media';

describe('MEDIA', () => {
  it('keeps the widths in rem, so they agree with Tailwind whatever the browser default font size', () => {
    // A px query would disagree with `md:` and `lg:` for anyone whose default font size isn't 16px.
    expect(MEDIA_WIDE).toBe('(min-width: 48rem)');
    expect(MEDIA_DESKTOP).toBe('(min-width: 64rem)');
  });

  it('names the preference queries', () => {
    expect(MEDIA_REDUCED_MOTION).toBe('(prefers-reduced-motion: reduce)');
    expect(MEDIA_DARK).toBe('(prefers-color-scheme: dark)');
  });
});
