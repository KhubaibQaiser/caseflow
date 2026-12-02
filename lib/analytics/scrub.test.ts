import { describe, expect, it } from 'vitest';

import { scrub, scrubContext } from './scrub';

// The real DataError is server-only, so the test stands in a class with the same name.
class DataError extends Error {
  override name = 'DataError';
}

describe('scrub', () => {
  it('replaces the message of an unknown error with its name and keeps the stack', () => {
    const out = scrub(new Error('Unexpected token in "Maria Lopez"'));
    expect(out.name).toBe('Error');
    expect(out.message).toBe('Error');
    expect(out.stack).toContain('scrub.test.ts');
  });

  it('keeps the message of our own error classes', () => {
    const out = scrub(new DataError('conflict'));
    expect(out.name).toBe('DataError');
    expect(out.message).toBe('conflict');
  });

  it('keeps only the code for a data exception (class 22)', () => {
    const out = scrub({
      code: '22001',
      message: 'value too long: "Maria Lopez"',
      details: 'Maria Lopez',
      hint: 'try less',
    });
    expect(out.message).toContain('22001');
    expect(JSON.stringify(out)).not.toMatch(/Maria|try less/);
  });

  it('keeps code and message for other database errors, never details or hint', () => {
    const out = scrub({
      code: '23505',
      message: 'duplicate key value violates unique constraint "contacts_pkey"',
      details: 'Key (email)=(maria@example.com) already exists.',
      hint: 'secret hint',
    });
    expect(out.message).toContain('23505');
    expect(out.message).toContain('duplicate key value');
    expect(JSON.stringify(out)).not.toMatch(/maria@example|secret hint/);
  });

  it('never throws on odd input', () => {
    for (const odd of ['a string', null, undefined, {}, 42, { code: 5 }]) {
      const out = scrub(odd);
      expect(typeof out.name).toBe('string');
      expect(out.name.length).toBeGreaterThan(0);
      expect(out.message).not.toContain('a string');
    }
  });

  it('does not throw when reading the error throws', () => {
    const hostile = new Proxy(
      {},
      {
        get() {
          throw new Error('boom');
        },
      },
    );
    expect(scrub(hostile).name).toBe('UnknownError');
  });
});

describe('scrubContext', () => {
  it('drops a value longer than 64 characters and keeps the rest', () => {
    expect(
      scrubContext({ id: 'abc', n: 3, ok: false, long: 'x'.repeat(65) }),
    ).toEqual({ id: 'abc', n: 3, ok: false });
  });

  it('returns an empty object for undefined', () => {
    expect(scrubContext(undefined)).toEqual({});
  });
});

describe('scrub stack and codes', () => {
  it('drops the message from the stack when the message is replaced', () => {
    const out = scrub(new Error('Unexpected token in "Maria Lopez"'));
    expect(out.stack).not.toContain('Maria');
    expect(out.stack?.startsWith('Error')).toBe(true);
    expect(out.stack).toMatch(/\n\s+at /);
  });

  it('drops a multi-line message from the stack', () => {
    const out = scrub(new Error('line one Maria\nline two lopez@example.com'));
    expect(out.stack).not.toMatch(/Maria|lopez/);
    expect(out.stack).toMatch(/\n\s+at /);
  });

  it('turns a stack with no frames into the name', () => {
    const e = new Error('secret Maria');
    e.stack = 'Error: secret Maria';
    expect(scrub(e).stack).toBe('Error');
  });

  it('leaves the stack alone when the message is kept', () => {
    const e = new DataError('conflict');
    expect(scrub(e).stack).toBe(e.stack);
  });

  it('treats a non-SQLSTATE code as not Postgres', () => {
    const e = Object.assign(new Error("no such file '/Users/maria/x'"), {
      code: 'ENOENT',
    });
    const out = scrub(e);
    expect(out.message).toBe('Error');
    expect(JSON.stringify(out)).not.toContain('maria');
  });

  it('drops the stack message for a class 22 error that is an Error', () => {
    const e = Object.assign(new Error('bad value "Maria"'), { code: '22P02' });
    expect(JSON.stringify(scrub(e))).not.toContain('Maria');
  });
});

describe('scrub ZodError', () => {
  const zodLike = () =>
    Object.assign(new Error('"lopez@example.com" is not valid'), {
      name: 'ZodError',
      issues: [
        {
          code: 'invalid_type',
          path: ['email'],
          message: 'bad lopez@example.com',
          received: 'lopez@example.com',
        },
        { code: 'too_small', path: ['notes', 0, 'body'], message: 'x' },
      ],
    });

  it('builds the message from issue codes and paths only', () => {
    const out = scrub(zodLike());
    expect(out.name).toBe('ZodError');
    expect(out.message).toBe(
      'invalid_type at email; too_small at notes.0.body',
    );
    expect(JSON.stringify(out)).not.toContain('lopez');
  });
});
