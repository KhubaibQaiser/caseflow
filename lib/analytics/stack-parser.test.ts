import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import { freshError } from './browser-scrub';

// @posthog/core is a dependency of posthog-js, not of this app, so it is required from where posthog-js lives.
const require = createRequire(require_resolve());
function require_resolve() {
  return createRequire(import.meta.url).resolve('posthog-js/package.json');
}
const { ErrorTracking } = require('@posthog/core') as {
  ErrorTracking: {
    createDefaultStackParser: () => (
      stack: string,
      skip?: number,
    ) => { filename?: string; lineno?: number; colno?: number }[];
  };
};
const parse = ErrorTracking.createDefaultStackParser();

function rewrite(lines: string[]) {
  const error = new Error('Jane Doe');
  error.stack = ['Error: Jane Doe', ...lines].join('\n');
  return freshError(error).stack ?? '';
}

describe('the SDK parser on a rewritten stack', () => {
  const own = `${location.origin}/_next/static/chunks/a.js?v=1`;

  it('keeps every Chrome frame with its line and column', () => {
    const stack = rewrite([
      '    at fn (https://host/contacts/abc?q=jane:10:5)',
      '    at https://host/contacts/abc?q=jane:11:6',
      '    at fn (/contacts/abc:12:7)',
      `    at k (${own}:13:8)`,
    ]);
    const frames = parse(stack);
    expect(frames.map((f) => [f.lineno, f.colno])).toEqual([
      [13, 8],
      [12, 7],
      [11, 6],
      [10, 5],
    ]);
    expect(JSON.stringify(frames)).not.toMatch(/contacts|abc|jane|q=/);
  });

  it('keeps every Firefox and Safari frame with its line and column', () => {
    const stack = rewrite([
      'fn@https://host/contacts/abc?q=jane:10:5',
      '@https://host/contacts/abc?q=jane:11:6',
      'https://host/contacts/abc?q=jane:12:7',
      `k@${own}:13:8`,
    ]);
    const frames = parse(stack);
    expect(frames.map((f) => [f.lineno, f.colno])).toEqual([
      [13, 8],
      [12, 7],
      [11, 6],
      [10, 5],
    ]);
    expect(JSON.stringify(frames)).not.toMatch(/contacts|abc|jane|q=/);
  });

  it('never gives a rewritten frame a filename that looks like a path here or under /_next/', () => {
    const frames = parse(
      rewrite(['    at fn (https://host/contacts/abc:1:2)']),
    );
    expect(frames[0]?.filename).not.toMatch(/^\/|_next/);
  });
});
