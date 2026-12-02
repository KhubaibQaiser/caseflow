# ADR-0015 — Send analytics and exception reports to PostHog (US), through our own path

## Title

Add PostHog for exception reporting and journey analytics, in the US region, reached through a path on our own domain, with a scrubbing rule in front of every report

## Status

`accepted` (Khubaib, 2026-12-02).

## Date

2026-12-02

## Context

- **What the BRIEF asks.** Nothing. The brief does not ask for analytics or exception reporting, and README lists it under "With more time". Khubaib asked for it on 2026-12-02, and DECISIONS row 46 moves it into scope.
- **Why.** Today the app only writes failures to the console (`lib/logger.ts`), so a failure a reviewer or user hits is invisible to us. Khubaib wants every unexpected exception reported from one central place per runtime, in the browser and on the server, with readable stack traces, and the critical user journeys tracked.
- **Fixed: client data.** This is a law firm's data. `lib/logger.ts` already bans names, emails, phone numbers, note text, matter text and search text from logs, and the logger's header says a sink that sends data off the machine must scrub `cause.message`.
- **Fixed: CSP.** `connect-src 'self'` and `script-src 'self' 'nonce-…' 'strict-dynamic'` (`lib/security/csp.ts`).
- **Fixed: `proxy.ts`.** It runs on every path without a file extension (`proxy.ts:81`).
- **Fixed: bundle.** First-load JS is capped at 250 kB per route, checked in CI by `pnpm size`. `/pipeline` is at 237 kB.
- **Fixed: dependencies and secrets.** Agents cannot add dependencies, Khubaib does. Secrets go in only through `gh secret set` and `vercel env add`.
- **Fixed: deploys.** They build in GitHub Actions, then Vercel (ADR-0008).
- **Khubaib's rulings (2026-12-02):**
  - exceptions are reported from one central place per runtime, not per call site or per API hook
  - server exceptions go to the same PostHog project, tagged `server`
  - the event list in the spec is approved
  - every event carries anonymous browser data: browser, OS, device type and country
  - a user is identified by Supabase user id and role only
  - the region is US
- **Unknown until built (settled in Task 1 of the plan):**
  - the size of `posthog-js`, and whether a dynamic import keeps it out of first-load JS
  - whether PostHog sees the visitor's country through a Next rewrite, not Vercel's
  - whether a rewrite can strip the `Cookie` header
  - whether `onRequestError` fires for Server Action errors in 16.4.6
  - whether the source-map upload matches the chunks our Actions build serves
  - PostHog's free-tier event and exception limits

## Options considered

### Option 1 — PostHog SDK through our own path (chosen)

`posthog-js` posts to a path on our domain and Next rewrites it to PostHog. `posthog-node` reports from the server.

- **Pros:**
  - The CSP stays `'self'`.
  - Ad blockers that filter by domain do not drop events.
  - The SDK supplies browser data and exception parsing.
- **Cons:**
  - Three rewrite rules to keep, and `proxy.ts` must skip the path.
  - The traffic counts against Vercel's quotas.
  - Rewrites forward cookies by default, so the session cookie must be stopped from leaving (see Decision).

### Option 2 — PostHog SDK direct

`posthog-js` posts to PostHog's host.

- **Pros:** The least code.
- **Cons:** The CSP has to allow PostHog's hosts, and ad blockers drop events.

### Option 3 — No browser SDK

A small client of our own posts to a route handler, which forwards with `posthog-node`.

- **Pros:** The smallest bundle.
- **Cons:** We would rebuild browser detection and stack-trace parsing by hand.

## Decision

Option 1, chosen by Khubaib on 2026-12-02. It keeps the CSP strict and does not lose events to ad blockers, and the SDK does the browser detection and stack parsing for us.

- **Vendor and region.** PostHog, US region _(Khubaib)_. The hosts are `us.i.posthog.com` and `us-assets.i.posthog.com`. Khubaib first ruled EU and re-ruled US on 2026-12-02, before any event was sent, because the project he created is in the US cloud. The proposal had recommended EU for its stricter client data rules. The reports hold no contact data, so the region does not change what leaves the app. It is a one-way door once events exist.
- **Transport.**
  - `next.config.ts` gets the three rewrites from PostHog's Next.js proxy guide (static assets, remote config, then the catch-all) and `skipTrailingSlashRedirect: true`. The path is not an obvious name such as `/analytics`. Working name: `/cf-ingest`.
  - `proxy.ts` handles that path first _(Khubaib, 2026-12-02, after the Task 1 spike)_. A rewrite alone forwards `Cookie` and `Authorization` unchanged, so the branch replaces the request headers with an allowlist before the rewrite runs, and returns before the CSP and sign-in code. The matcher gets a second entry so the script files under the path reach the branch too.
  - The visitor's IP is set from the header the platform sets, never from a visitor-sent `X-Forwarded-For`. This is checked live in Task 9.
  - A route handler with our own fetch was the alternative. It was not chosen: more code and one function call per event.
- **Browser.**
  - `instrumentation-client.ts` registers the `error` and `unhandledrejection` handlers at start.
  - The SDK loads with a dynamic `import()` after first paint. Errors caught before it loads wait in a capped in-memory queue.
  - Options: `api_host` is the proxy path, autocapture off, session recording off, `person_profiles: 'identified_only'`, exception autocapture on.
  - `$pageview` carries the route pattern (`/contacts/[id]`), never the URL, the id or the search params.
- **Server.** `instrumentation.ts` exports `register()` and `onRequestError()`. `onRequestError` reports every error thrown in a Server Component render, a Server Action, a route handler or the proxy. `register()` creates one `posthog-node` client and flushes before the function ends. Server events carry the user agent and the country from `x-vercel-ip-country`.
- **One sink for handled failures.** The logger keeps its API. A PostHog sink installed with `setLogSink` turns `logger.error` into an exception report and `logger.warn` into a `warning_logged` event. The console sink still runs.
- **What is sent.**
  - Exception type and stack frames.
  - The event list in the spec: sign in and out, search, filters, sort, page, quick view, contact create and update, edit conflict, follow-up reschedule, note added, pipeline moves and retries, blocked actions and `$pageview`.
  - Properties are ids, codes, statuses, counts, booleans, key names and route patterns.
  - The Supabase user id and role.
  - Browser, OS, device type and country.
- **What is never sent.**
  - Contact names, emails, phone numbers, note text, matter text and search text. Search sends only its length and its result count.
  - The session cookie and any `Authorization` header.
  - Email or name for a person. The two demo accounts are shared, so a person in PostHog is an account, not a human.
  - Session recordings and autocaptured clicks or typed text.
- **The scrubbing rule.** One function, `scrub`, sits in front of every report in both runtimes, and `before_send` in the browser SDK applies it too.
  - Exception type and stack frames are kept.
  - The message is kept only for an allowlist of our own error classes (`DataError` with its code, the Zod issue codes and paths without values). For anything else the message is replaced with the error's name.
  - Database errors keep `code`, and `message` except for SQLSTATE class 22. `details` and `hint` are never sent.
  - Context values are ids, codes, statuses, counts and booleans. The `LogContext` type already limits them to primitives.
- **Identity.** `identify(userId, { role })` after sign-in. `reset()` on sign-out and on session expiry.
- **Consent.** No consent banner. _(Assumption, not yet ruled: it flips if Khubaib wants a banner for where the users are. The alternative is `opt_out_capturing_by_default` plus a banner, as its own task. Spec decision 3.)_
- **Stack traces.** `@posthog/nextjs-config` wraps `next.config.ts`. A production build generates source maps, injects a chunk id into each file, uploads the maps to PostHog and deletes them from the output, so they are never served. It needs a personal API key and the project id at build time.
- **Configuration and failure.**
  - The public project token is `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`.
  - With no token, nothing is installed and the console sink only runs. Local development, unit, integration and e2e tests run this way. `register()` logs one line saying reporting is off.
  - In production a missing token fails the deploy guard.
  - A failed send is dropped after the SDK's own retries. It is never rethrown and never reported to itself.

## Consequences

- **New dependencies.** `posthog-js`, `posthog-node` and `@posthog/nextjs-config`, pinned exactly. Khubaib adds them, because the dependency guard blocks agents.
- **A third party receives usage data.** It is anonymous browser data plus user id and role, scrubbed as above.
- **New secrets.** `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` (public by design), `POSTHOG_API_KEY` (a personal key with error-tracking write, build time only) and `POSTHOG_PROJECT_ID`. They go in with `gh secret set` and `vercel env add` from piped values. Names, with no values, go in the env template and in RUNBOOK.
- **Build.** The build that uploads source maps must be the build that is served. ADR-0008's deploy builds once in Actions, so this holds, and Task 1 confirms it.
- **Bundle.** First-load JS must stay under 250 kB. The SDK is out of the first-load bundle only if the dynamic import works, which Task 1 measures with `pnpm size`.
- **Tests.** A fake sink for unit tests (`tests/log-sink.ts` exists) and no network in tests.
- **Docs change when it ships.** README moves analytics from "With more time" to a built feature, and RUNBOOK gains its setup notes.
- **Dashboards and alerts** in PostHog are set up by hand after events flow.
- **Lifecycle.** Khubaib accepted this ADR on 2026-12-02, before Task 1 ran. The unknowns above are checked in Task 1, and an unfavourable result comes back to Khubaib before more is built.

## Rejected and why

- **Rejected: the SDK posting to PostHog's host directly.** It is the least code, but the CSP would have to allow PostHog's hosts and ad blockers would drop events.
- **Rejected: our own client with no browser SDK.** It has the smallest bundle, but we would rebuild browser detection and stack-trace parsing by hand.

## Sources

- PostHog, Next.js rewrites as a reverse proxy (the three rewrites, `skipTrailingSlashRedirect`, the middleware matcher warning, cookies forwarded by default) — https://posthog.com/docs/advanced/proxy/nextjs — read 2026-12-02
- PostHog, Source maps for Next.js (`@posthog/nextjs-config`, its environment variables, the chunk id check) — https://posthog.com/docs/error-tracking/upload-source-maps/nextjs — read 2026-12-02
