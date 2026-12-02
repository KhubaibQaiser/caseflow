import type { LogContext } from '@/lib/logger';

export type ScrubbedError = {
  name: string;
  message: string;
  stack: string | undefined;
};

/** Error classes whose messages we wrote. Matched by `name`: the classes live in server-only files this module cannot import. */
// ponytail: a spoofed or subclassed name keeps its message; the server sink (plan Task 4) should check `instanceof` before it calls `scrub`, and allowlisted messages must stay free of user text.
export const OWN_ERROR_NAMES: readonly string[] = [
  'DataError',
  'NoProfileError',
];

// Ids, codes and route patterns only: no spaces, no `@`.
const SAFE_CONTEXT_STRING = /^[A-Za-z0-9_.:/[\]-]{1,64}$/;
const SAFE_NAME = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/;
const SAFE_ZOD_KEY = /^[A-Za-z_][A-Za-z0-9_]{0,39}$/;
const SAFE_ZOD_CODE = /^[a-z_]{1,40}$/;

const safeName = (name: unknown): string =>
  typeof name === 'string' && SAFE_NAME.test(name) ? name : 'Error';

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

/**
 * Swaps the engine's "Name: message" header for the safe name. A stack with no header (Firefox, Safari)
 * is kept. The final guard does not trust the engine: if the message survives anywhere, only the name is sent.
 */
function stackWithoutMessage(
  stack: string | undefined,
  rawName: unknown,
  message: unknown,
  name: string,
) {
  if (stack === undefined) return undefined;
  const msg = typeof message === 'string' ? message : '';
  const raw = typeof rawName === 'string' ? rawName : '';
  const headers = [`${raw}: ${msg}`, raw, msg].filter((h) => h !== '');
  const header = headers.find((h) => stack.startsWith(h));
  const result =
    header === undefined ? stack : name + stack.slice(header.length);
  const leaks = [msg, ...msg.split('\n').map((l) => l.trim())].some(
    (part) => part !== '' && result.includes(part),
  );
  return leaks ? name : result;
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
      const code =
        typeof i.code === 'string' && SAFE_ZOD_CODE.test(i.code)
          ? i.code
          : 'invalid';
      const path = Array.isArray(i.path)
        ? i.path
            .filter((p) => typeof p === 'string' || typeof p === 'number')
            .map((p) =>
              typeof p === 'number' || SAFE_ZOD_KEY.test(p) ? p : '*',
            )
            .join('.')
        : '';
      return path ? `${code} at ${path}` : code;
    })
    .join('; ');
}

function scrubUnsafe(cause: unknown): ScrubbedError {
  const stack = cause instanceof Error ? cause.stack : undefined;
  const name = cause instanceof Error ? safeName(cause.name) : 'Error';
  const bare = () =>
    cause instanceof Error
      ? stackWithoutMessage(stack, cause.name, cause.message, name)
      : undefined;
  if (isZodShaped(cause)) {
    return { name, message: zodMessage(cause), stack: bare() };
  }
  if (isPostgresShaped(cause)) {
    // Class 22 drops the message, so it must leave the stack too.
    return {
      name: cause instanceof Error ? name : 'PostgresError',
      message: pgMessage(cause),
      stack: isDataException(cause) ? bare() : stack,
    };
  }
  if (cause instanceof Error) {
    if (OWN_ERROR_NAMES.includes(cause.name)) {
      return { name, message: cause.message, stack };
    }
    return { name, message: name, stack: bare() };
  }
  const other =
    typeof cause === 'object' && cause !== null
      ? 'UnknownError'
      : 'NonErrorThrown';
  return { name: other, message: other, stack: undefined };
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

/** Keeps string values only if they look like an id, code or route pattern. */
export function scrubContext(context: LogContext | undefined): LogContext {
  const out: LogContext = {};
  for (const [key, value] of Object.entries(context ?? {})) {
    if (typeof value === 'string' && !SAFE_CONTEXT_STRING.test(value)) continue;
    out[key] = value;
  }
  return out;
}
