import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

import type { ContactInput } from '@/lib/contracts/contact';
import type { Database } from '@/lib/supabase/database.types';
import { captureLogs } from '@/tests/log-sink';

import { insertContact, setStatus } from './mutations';

const logs = captureLogs();
const logged = () => JSON.stringify(logs.error.mock.calls);

// A name and an email as a constraint violation's `details` would carry them.
const ROW_VALUES =
  'Key (email)=(ana.reyes@firm.test) of Ana Reyes already exists.';

// Every builder step returns the chain; awaiting or `.single()`/`.maybeSingle()` settles with `result`.
function fakeDb(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  for (const step of ['insert', 'update', 'select', 'eq', 'is'])
    chain[step] = () => chain;
  chain.single = () => Promise.resolve(result);
  chain.maybeSingle = () => Promise.resolve(result);
  return { from: () => chain } as unknown as SupabaseClient<Database>;
}

describe('write failures are logged without row values', () => {
  it('logs an unknown database error by code and message, never details or hint', async () => {
    const db = fakeDb({
      data: null,
      error: {
        code: 'XX000',
        message: 'internal error',
        details: ROW_VALUES,
        hint: ROW_VALUES,
      },
    });
    const r = await insertContact(db, {} as ContactInput);
    expect(r).toMatchObject({ ok: false, error: { code: 'server' } });
    expect(logs.error).toHaveBeenCalledExactlyOnceWith(
      'run database query',
      'internal error',
      { code: 'XX000' },
    );
    expect(logged()).not.toContain('ana.reyes');
    expect(logged()).not.toContain('Ana Reyes');
  });

  it('leaves the message out of a data exception, which echoes the value', async () => {
    const db = fakeDb({
      data: null,
      error: {
        code: '22007',
        message: 'invalid input syntax for type date: "ana.reyes@firm.test"',
      },
    });
    await insertContact(db, {} as ContactInput);
    expect(logs.error).toHaveBeenCalledExactlyOnceWith(
      'run database query',
      undefined,
      { code: '22007' },
    );
    expect(logged()).not.toContain('ana.reyes');
  });

  it('logs a row that fails validation by path and code, not by value', async () => {
    const db = fakeDb({
      data: {
        id: 'c1',
        full_name: 'Ana Reyes',
        email: 'ana.reyes@firm.test',
        phone: null,
        matter_type: 'ana.reyes@firm.test',
        referral_source: null,
        status: 'lead',
        follow_up_on: null,
        created_at: '2026-11-01T00:00:00+00:00',
        updated_at: '2026-11-01T00:00:00+00:00',
      },
      error: null,
    });
    const r = await setStatus(db, 'c1', 'lead', '2026-11-30');
    expect(r).toMatchObject({ ok: false, error: { code: 'server' } });
    expect(logs.error).toHaveBeenCalledExactlyOnceWith(
      'read updated contact',
      'matterType:invalid_value',
      undefined,
    );
    expect(logged()).not.toContain('ana.reyes');
    expect(logged()).not.toContain('Ana Reyes');
  });
});
