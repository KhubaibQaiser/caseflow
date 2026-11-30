/** The digest Next puts on a Server Component error; it matches the server log. */
export function digestOf(error: unknown): string | undefined {
  return error instanceof Error &&
    'digest' in error &&
    typeof error.digest === 'string'
    ? error.digest
    : undefined;
}
