import { describe, expect, it } from 'vitest';

import { normalizeHref } from './normalize-href';

describe('normalizeHref', () => {
  it.each([
    ['example.com', 'https://example.com'],
    ['  example.com/a@b  ', 'https://example.com/a@b'],
    ['a@b.co', 'mailto:a@b.co'],
    ['http://example.com', 'http://example.com'],
    ['HTTPS://example.com', 'HTTPS://example.com'],
    ['mailto:a@b.co', 'mailto:a@b.co'],
    ['javascript:alert(1)', 'javascript:alert(1)'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeHref(input)).toBe(expected);
  });
});
