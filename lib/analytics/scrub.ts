import type { LogContext } from '@/lib/logger';

export type ScrubbedError = {
  name: string;
  message: string;
  stack: string | undefined;
};

/** Error classes whose messages we wrote. Matched by `name`: the classes live in server-only files this module cannot import. */
export const OWN_ERROR_NAMES: readonly string[] = [
  'DataError',
  'NoProfileError',
];

const MAX_CONTEXT_VALUE_LENGTH = 64;

type PostgresShaped = { code: string; message?: string };

const isPostgresShaped = (v: unknown): v is PostgresShaped =>
  typeof v === 'object' &&
  v !== null &&
  'code' in v &&
  typeof v.code === 'string';

function pgMessage(e: PostgresShaped): string {
  // Class 22 (data exception): the message echoes the offending value, so the code alone is sent.
  if (e.code.startsWith('22') || typeof e.message !== 'string') return e.code;
  return `${e.code}: ${e.message}`;
}

function scrubUnsafe(cause: unknown): ScrubbedError {
  const isError = cause instanceof Error;
  const stack = isError ? cause.stack : undefined;
  if (isPostgresShaped(cause)) {
    return {
      name: isError ? cause.name : 'PostgresError',
      message: pgMessage(cause),
      stack,
    };
  }
  if (isError) {
    const keep = OWN_ERROR_NAMES.includes(cause.name);
    return {
      name: cause.name,
      message: keep ? cause.message : cause.name,
      stack,
    };
  }
  const name =
    typeof cause === 'object' && cause !== null
      ? 'UnknownError'
      : 'NonErrorThrown';
  return { name, message: name, stack };
}

/** Strips anything the code did not choose from an error before it leaves the machine. Never throws. */
export function scrub(cause: unknown): ScrubbedError {
  try {
    return scrubUnsafe(cause);
  } catch {
    // A hostile or broken object (throwing getter, revoked proxy) must not break reporting; send a bare name.
    return { name: 'UnknownError', message: 'UnknownError', stack: undefined };
  }
}

/** Drops context values that are too long to be an id or a code. */
export function scrubContext(context: LogContext | undefined): LogContext {
  const out: LogContext = {};
  for (const [key, value] of Object.entries(context ?? {})) {
    if (typeof value === 'string' && value.length > MAX_CONTEXT_VALUE_LENGTH)
      continue;
    out[key] = value;
  }
  return out;
}
