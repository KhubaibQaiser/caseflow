// Only these reach PostHog. Cookie, Authorization and Referer carry the session and page URLs.
const ALLOWED = [
  'content-type',
  'content-encoding',
  'user-agent',
  'accept',
  'accept-encoding',
];

/** Builds the headers sent to PostHog: the allowlist plus the platform's client IP, never the visitor's. */
export function forwardHeaders(incoming: Headers): Headers {
  const out = new Headers();
  for (const name of ALLOWED) {
    const value = incoming.get(name);
    if (value !== null) out.set(name, value);
  }
  // x-real-ip is set by the platform; a visitor-sent x-forwarded-for is never copied.
  const ip = incoming.get('x-real-ip');
  if (ip !== null) out.set('x-forwarded-for', ip);
  return out;
}
