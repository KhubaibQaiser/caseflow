import { afterEach, expect, it, vi } from 'vitest';

import { fail, ok } from '@/lib/contracts/result';
import { consoleSink, setLogSink } from '@/lib/logger';

import { attempt } from './attempt';

afterEach(() => setLogSink(consoleSink));

it('passes a settled result through', async () => {
  const failed = fail('conflict', 'Changed.');
  expect(await attempt(() => Promise.resolve(ok(1)), 'save', 'x')).toEqual(
    ok(1),
  );
  expect(await attempt(() => Promise.resolve(failed), 'save', 'x')).toBe(
    failed,
  );
});

it('turns a throw into a server failure with the given words, and logs the cause', async () => {
  const sink = { error: vi.fn(), warn: vi.fn() };
  setLogSink(sink);
  const cause = new TypeError('Failed to fetch');
  const result = await attempt(
    () => Promise.reject(cause),
    'save contact',
    'Offline.',
    {
      id: 'c1',
    },
  );
  expect(result).toEqual(fail('server', 'Offline.'));
  expect(sink.error).toHaveBeenCalledExactlyOnceWith('save contact', cause, {
    id: 'c1',
  });
});
