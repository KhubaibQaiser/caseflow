import type { NextConfig } from 'next';
import { analyticsConfig, INGEST_PATH } from './lib/analytics/config';

const production = process.env.VERCEL_ENV === 'production';

// Static headers for every route. The CSP is per-request and lives in proxy.ts.
const securityHeaders = [
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ...(production
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains',
        },
      ]
    : []),
];

// PostHog's proxy guide, US hosts. Off with no token, so such a deploy is unchanged.
const analytics = analyticsConfig() !== null;
const ingestRewrites = [
  {
    source: `${INGEST_PATH}/static/:path*`,
    destination: 'https://us-assets.i.posthog.com/static/:path*',
  },
  {
    source: `${INGEST_PATH}/array/:path*`,
    destination: 'https://us-assets.i.posthog.com/array/:path*',
  },
  {
    source: `${INGEST_PATH}/:path*`,
    destination: 'https://us.i.posthog.com/:path*',
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  rewrites: async () => (analytics ? ingestRewrites : []),
  // PostHog needs its trailing-slash URLs untouched; proxy.ts redirects the rest itself.
  ...(analytics ? { skipTrailingSlashRedirect: true } : {}),
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
  // AGENTS.md is hand-written; stop `next dev` from injecting its managed block.
  agentRules: false,
  // Enables forbidden() and forbidden.tsx (experimental in 16.4).
  // Action payloads are a note (2,000 characters) or a contact form, so well under 1mb; the cap is explicit, not the default.
  experimental: {
    authInterrupts: true,
    serverActions: { bodySizeLimit: '1mb' },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
