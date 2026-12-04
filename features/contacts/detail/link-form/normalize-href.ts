/** "example.com" and "a@b.co" are what people type; give them the scheme the schema wants. */
export function normalizeHref(value: string): string {
  const v = value.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
  return v.includes('@') && !v.includes('/') ? `mailto:${v}` : `https://${v}`;
}
