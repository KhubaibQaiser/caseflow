/** Where a session that ended goes to sign in again; `next` is the path to come back to. */
export function expiredSignInUrl(next?: string): string {
  return `/login?reason=expired${next ? `&next=${encodeURIComponent(next)}` : ''}`;
}
