import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { ROUTES, routePattern } from './browser-scrub';

const UNMATCHED = '/(unmatched)';

describe('routePattern fails closed', () => {
  it('never returns a dynamic path when the params are empty', () => {
    expect(routePattern('/contacts/abc', {})).toBe(UNMATCHED);
    expect(routePattern('/contacts/abc/edit', {})).toBe(UNMATCHED);
  });

  it('treats a not-found style path with no params as unmatched', () => {
    expect(routePattern('/no/such/page', {})).toBe(UNMATCHED);
    expect(routePattern('/contacts/pipeline', {})).toBe(UNMATCHED);
  });

  it('names a catch-all value, and an optional catch-all with no value stays on its static route', () => {
    expect(routePattern('/a/b', { missing: ['a', 'b'] })).toBe('/[...missing]');
    expect(routePattern('/pipeline', {})).toBe('/pipeline');
    expect(routePattern('/', {})).toBe('/');
  });

  it('is unmatched when one param is replaced and an unknown extra segment is left', () => {
    expect(routePattern('/contacts/abc/zzz', { id: 'abc' })).toBe(UNMATCHED);
    expect(routePattern('/contacts/abc/jane', { id: 'abc' })).toBe(UNMATCHED);
  });

  it('is unmatched when a param value is not in the path', () => {
    expect(routePattern('/contacts/abc', { id: 'zzz' })).toBe(UNMATCHED);
  });

  it('names params on known routes, encoded values included', () => {
    expect(routePattern('/contacts/abc/edit', { id: 'abc' })).toBe(
      '/contacts/[id]/edit',
    );
    expect(routePattern('/contacts/a%20b', { id: 'a b' })).toBe(
      '/contacts/[id]',
    );
    expect(routePattern('/dev/skeleton/table', { name: 'table' })).toBe(
      '/dev/skeleton/[name]',
    );
  });
});

// Every page under app/ as a route pattern: route groups, @slots and _private folders do not count.
function appRoutes(dir = 'app', parts: string[] = []): string[] {
  const entries = readdirSync(join(process.cwd(), dir), {
    withFileTypes: true,
  });
  const own = entries.some(
    (e) => e.isFile() && /^(page|route)\.(t|j)sx?$/.test(e.name),
  )
    ? ['/' + parts.join('/')]
    : [];
  const nested = entries
    .filter(
      (e) =>
        e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('@'),
    )
    .flatMap((e) =>
      appRoutes(
        join(dir, e.name),
        /^\(.*\)$/.test(e.name) ? parts : [...parts, e.name],
      ),
    );
  return [...own, ...nested];
}

describe('ROUTES', () => {
  it('is exactly the set of pages under app/, so a new page fails here until it is listed', () => {
    expect([...ROUTES].sort()).toEqual([...new Set(appRoutes())].sort());
  });
});
