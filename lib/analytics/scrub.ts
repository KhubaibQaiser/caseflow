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

// A real SQLSTATE: exactly five digits and capital letters. Node's ENOENT and friends are not.
const SQLSTATE = /^[0-9A-Z]{5}$/;

const isPostgresShaped = (v: unknown): v is PostgresShaped =>
  typeof v === 'object' &&
  v !== null &&
  'code' in v &&
  typeof v.code === 'string' &&
  SQLSTATE.test(v.code);

const isDataException = (e: PostgresShaped) => e.code.startsWith('22');

function pgMessage(e: PostgresShaped): string {
  // Class 22 (data exception): the message echoes the offending value, so the code alone is sent.
  if (isDataException(e) || typeof e.message !== 'string') return e.code;
  return `${e.code}: ${e.message}`;
}

const FRAME = /^\s*at\s|@.*:\d+/;

/** Replaces everything before the first frame line (V8 and others put "Name: message" there) with the name. */
function stackWithoutMessage(stack: string | undefined, name: string) {
  if (stack === undefined) return undefined;
  const lines = stack.split('\n');
  const first = lines.findIndex((l) => FRAME.test(l));
  return first === -1 ? name : [name, ...lines.slice(first)].join('\n');
}

type ZodShaped = { issues: { code?: unknown; path?: unknown }[] };

const isZodShaped = (v: unknown): v is Error & ZodShaped =>
  v instanceof Error &&
  v.name === 'ZodError' &&
  'issues' in v &&
  Array.isArray(v.issues);

// Codes and key paths only. Never an issue's message, received value or input.
function zodMessage(e: ZodShaped): string {
  return e.issues
    .map((i) => {
      const code = typeof i.code === 'string' ? i.code : 'unknown';
      const path = Array.isArray(i.path)
        ? i.path
            .filter((p) => typeof p === 'string' || typeof p === 'number')
            .join('.')
        : '';
      return path ? `${code} at ${path}` : code;
    })
    .join('; ');
}

function scrubUnsafe(cause: unknown): ScrubbedError {
  const stack = cause instanceof Error ? cause.stack : undefined;
  if (isZodShaped(cause)) {
    return {
      name: cause.name,
      message: zodMessage(cause),
      stack: stackWithoutMessage(stack, cause.name),
    };
  }
  if (isPostgresShaped(cause)) {
    const name = cause instanceof Error ? cause.name : 'PostgresError';
    // Class 22 drops the message, so it must leave the stack too.
    return {
      name,
      message: pgMessage(cause),
      stack: isDataException(cause) ? stackWithoutMessage(stack, name) : stack,
    };
  }
  if (cause instanceof Error) {
    if (OWN_ERROR_NAMES.includes(cause.name)) {
      return { name: cause.name, message: cause.message, stack };
    }
    return {
      name: cause.name,
      message: cause.name,
      stack: stackWithoutMessage(stack, cause.name),
    };
  }
  const name =
    typeof cause === 'object' && cause !== null
      ? 'UnknownError'
      : 'NonErrorThrown';
  return { name, message: name, stack: undefined };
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
