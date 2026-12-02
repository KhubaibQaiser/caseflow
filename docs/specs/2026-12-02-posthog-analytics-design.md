# PostHog analytics and exception reporting: design

> **Status: approved by Khubaib on 2026-12-02. The region is US, re-ruled by Khubaib the same day (it was EU at approval). Not built.** Written 2026-12-02 from an interview with Khubaib. Rulings are marked _(Khubaib)_. Everything else is Claude's proposal and can be corrected.

## Intent

Get visibility into every unexpected exception, in the browser and on the server, with readable stack traces. Track the critical user journeys and actions. Both go to PostHog.

Today the app only writes failures to the console (`lib/logger.ts`), so a failure a reviewer or user hits is invisible to us.

## Goals

- Every unexpected exception is reported from one central place per runtime. No per-call-site or per-hook reporting code. _(Khubaib: "must be via a middleware not every api hook")_
- Server-side exceptions are reported too, tagged `server`, in the same PostHog project. _(Khubaib)_
- The journeys and actions in "Events" below are tracked. _(Khubaib approved the list)_
- Every event carries anonymous browser data: browser, OS, device type and country. _(Khubaib)_
- A user is identified by Supabase user id and role only. _(Khubaib, option A)_

## Non-goals

- Session replay, heatmaps, surveys, feature flags, experiments.
- Autocapture of clicks and typed text.
- A consent banner. See "Decisions for Khubaib", item 3.
- Dashboards and alerts in PostHog. They are set up by hand after events flow.

## Anti-goals

- Contact data leaving the app: names, emails, phone numbers, note text, matter text, search text. This is a law firm's client data, and `lib/logger.ts` already bans it from logs.
- The session cookie reaching PostHog.
- First-load JavaScript going over the 250 kB budget (`/pipeline` is at 237 kB).
- A PostHog outage or an ad blocker breaking the app, or a reporting failure throwing into user code.

## Constraints (from the repo)

| Fact | Source |
|---|---|
| Next 16.4.6, React 19.3.1. Reads are Server Components, writes are Server Actions. There are no API hooks | `package.json`, ADR-0002 |
| One logger with a swappable sink (`setLogSink`), console only today | `lib/logger.ts` |
| Next has `instrumentation.ts` (`register`, `onRequestError`) and `instrumentation-client.ts` (`onRouterTransitionStart`) | `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/` |
| CSP is `connect-src 'self'` and `script-src 'self' 'nonce-…' 'strict-dynamic'` | `lib/security/csp.ts` |
| `proxy.ts` runs on every path without a file extension | `proxy.ts:81` |
| First-load JS budget 250 kB per route, checked in CI by `pnpm size` | `docs/RUNBOOK.md` |
| Agents cannot add dependencies. Khubaib adds them | dependency guard |
| Deploys build in GitHub Actions, then Vercel | ADR-0008 |
| Secrets go in only through `gh secret set` and `vercel env add` | `AGENTS.md` |

## Approaches

| Approach | How | Trade-off |
|---|---|---|
| **1. PostHog SDK through our own path** _(chosen by Khubaib)_ | `posthog-js` posts to a path on our domain and Next rewrites it to PostHog. `posthog-node` reports from the server | The CSP stays `'self'`. Ad blockers that filter by domain do not drop events. The SDK supplies browser data and exception parsing. Cost: three rewrite rules, and the traffic counts against Vercel's quotas |
| 2. PostHog SDK direct | `posthog-js` posts to PostHog's host | Least code. The CSP has to allow PostHog's hosts, and ad blockers drop events |
| 3. No browser SDK | A small client of our own posts to a route handler, which forwards with `posthog-node` | Smallest bundle. We would rebuild browser detection and stack-trace parsing by hand |

## Design

### 1. Transport

- `next.config.ts` gets the three rewrites from PostHog's Next.js proxy guide (static assets, remote config, then the catch-all) and `skipTrailingSlashRedirect: true`. The path is not an obvious name such as `/analytics`. Working name: `/cf-ingest`.
- **`proxy.ts` handles that path first and cleans its headers** _(Khubaib, 2026-12-02, after the Task 1 spike)_. The spike showed that a rewrite alone sends `Cookie` and `Authorization` to PostHog unchanged, and that `proxy.ts` can replace the request headers before the rewrite runs. So `proxy()` starts with a branch for `/cf-ingest`: it builds the outgoing headers from an allowlist and returns `NextResponse.next({ request: { headers } })`. It returns before the CSP, sign-in and `/dev` code, so the auth redirect never swallows a capture request. An earlier draft said the matcher must exclude the path. That is replaced by this.
- **Every `/cf-ingest` request must reach that branch.** The current matcher skips paths ending in `.js` and other static extensions, and PostHog's script lives under `/cf-ingest/static/`. Left alone, those requests would skip `proxy.ts` and carry the session cookie to PostHog. The matcher gets a second entry that covers the whole path.
- **The allowlist, not a denylist.** Only the headers PostHog needs go out: content type and encoding, `User-Agent`, `Accept` and `Accept-Encoding`. `Cookie`, `Authorization` and anything not listed are never forwarded. That includes `Referer`, which would carry page URLs with contact ids and search text. Whether PostHog accepts requests without `Origin` and `Referer` is _not verified live_ and is checked in Task 9.
- **The visitor's IP comes from the platform, never from the visitor.** The spike showed a visitor-sent `X-Forwarded-For` passes through a rewrite unchanged, so a visitor could pick their own country. The branch drops the incoming value and sets `X-Forwarded-For` from the header Vercel sets itself (`x-real-ip`). With no such header, as in local runs, it sets no visitor-chosen value (Next may add the socket address itself). `x-vercel-forwarded-for` is the sturdier source if the app ever sits behind another proxy. That Vercel sets it and a visitor cannot override it is _not verified live_ and is checked in Task 9 with a forged header.
- **It must not break the app** _(Khubaib's condition)_. Every other path behaves as before: the existing `proxy.test.ts` cases and the e2e suite pass unchanged. The rewrites and the `proxy.ts` branch exist only when the token is set, so a deploy without it is the app as it is today. One global side effect needs care: PostHog's guide requires `skipTrailingSlashRedirect: true`, which stops Next redirecting `/contacts/` to `/contacts` across the whole app. `proxy.ts` reproduces that 308 for every path outside `/cf-ingest`, with a test _(Claude's proposal)_.
- Region is US, see decision 1.

### 2. Browser

- `instrumentation-client.ts` registers two global handlers at start: `error` and `unhandledrejection`. They are a few lines and add almost nothing to first load.
- The PostHog SDK is loaded with a dynamic `import()` after first paint, so it is not in any route's first-load JS. Errors caught before it loads wait in a small in-memory queue (capped, oldest dropped) and are sent once it is ready.
- SDK options: `api_host` is the proxy path, autocapture off, session recording off, `person_profiles: 'identified_only'`, exception autocapture on.
- A small hook sends `$pageview` with the route pattern (`/contacts/[id]`), rebuilt from `usePathname()` and `useParams()`, on first load and on each path change. Search params are never sent. _(Amended 2026-12-02 after review: `onRouterTransitionStart` in 16.4.6 receives only the destination URL and does not fire on first load.)_
- The eight `error.tsx` boundaries already call `useLogError`, which calls the logger. They need no change: the logger sink reports them.
- A failed lazy chunk (`ChunkLoadError`) arrives through the same global handlers or the nearest boundary.

### 3. Server

- `instrumentation.ts` exports `register()` and `onRequestError()`.
- `onRequestError` is the "middleware" for server failures: Next calls it for every error thrown in a Server Component render, a Server Action, a route handler or the proxy. It reports the error with the route path, the route type and the request method.
- `register()` creates one `posthog-node` client and installs the PostHog log sink. Events are flushed before the function ends (`flushAt: 1` or an awaited flush), because a serverless function can freeze right after the response.
- The user id and role come from the session when one exists. A failure with no session is reported without a person.
- Server events carry the browser and country too: the user agent from the request header and the country from Vercel's `x-vercel-ip-country` header, set as event properties.

### 4. One sink for handled failures

`lib/logger.ts` keeps its API. A PostHog sink is installed by `setLogSink` in both runtimes:

- `logger.error(operation, cause, context)` becomes an exception report with `operation` and `context` as properties.
- `logger.warn(...)` becomes an event `warning_logged`, not an exception, so recovered failures do not page anyone.
- The console sink still runs, so local development and Vercel logs are unchanged.

### 5. Scrubbing

The logger's header already says a sink that sends data off the machine must scrub `cause.message`. One function, `scrub`, sits in front of every report in both runtimes:

- Exception type and stack frames are kept.
- The message is kept only for an allowlist of our own error classes (`DataError` with its code, the Zod issue codes and paths without values). For anything else the message is replaced with the error's name.
- Database errors keep `code`, and `message` except for SQLSTATE class 22, as the logger rule says. `details` and `hint` are never sent.
- Context values are ids, codes, statuses, counts and booleans. The `LogContext` type already limits them to primitives.
- `before_send` in the browser SDK applies the same function, so SDK-captured exceptions are scrubbed too.

### 6. Identity

- After sign-in, `identify(userId, { role })`. On sign-out and on session expiry, `reset()`.
- No email, no name. The two demo accounts are shared by all reviewers, so a person in PostHog is an account, not a human. Browser, OS and country still tell sessions apart.

### 7. Events

One module, `lib/analytics/events.ts`, holds the event names and the type of each event's properties, so a wrong property is a type error. One function, `track(event, props)`, is the only way to send. It never throws.

| Journey | Event | Properties |
|---|---|---|
| Sign in | `signed_in`, `signed_out`, `session_expired` | role |
| Sign in | `sign_in_failed` | error code, status |
| Find a contact | `list_searched` | query length, result count |
| Find a contact | `filters_applied` | which groups are set, how many values each, result count |
| Find a contact | `sort_changed`, `page_changed`, `quick_view_used` | sort key and direction, page and page size, view name |
| Intake | `contact_created`, `contact_updated` | status, has email, has phone, has follow-up |
| Intake | `edit_conflict_shown` | none |
| Follow up | `follow_up_rescheduled` | days from today, was overdue |
| Follow up | `note_added` | character count, has formatting |
| Pipeline | `contact_moved` | from, to, by `menu` or `drag`, pointer or keyboard |
| Pipeline | `move_failed`, `move_retried` | from, to, result code |
| Blocked | `viewer_blocked` | which action |
| Every screen | `$pageview` | route pattern |

Where each is sent: writes are tracked on the server, inside the Server Action after the write succeeds, because the server knows the true outcome. View-only actions (search, sort, filter, page, quick view, a blocked click) are tracked in the browser from the hook that already owns that action. No component file gains logic.

### 8. Stack traces

- `@posthog/nextjs-config` wraps `next.config.ts`. On a production build it generates source maps, injects a chunk id into each file, uploads the maps to PostHog and deletes them from the output, so they are never served.
- It needs a personal API key and the project id at build time. Both are secrets in GitHub Actions and Vercel, set from piped values.
- The build that uploads must be the build that is served, since PostHog matches on the injected chunk id. ADR-0008's deploy builds once in Actions, so this holds, and Task 1 confirms it.

### 9. Configuration and failure

- The public project token is `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`. It is public by design, like any browser analytics key.
- With no token set, nothing is installed: no SDK import, no rewrites traffic, console sink only. Local development, unit tests, integration tests and e2e run this way. This is a deliberate off state, not a silent fallback: `register()` logs one line at start saying reporting is off.
- In production a missing token fails the deploy guard, so production can never run without reporting by accident.
- A failed send is dropped after the SDK's own retries. It is never rethrown and never reported to itself.

## What is not verified yet

| Unknown | How Task 1 settles it |
|---|---|
| Size of `posthog-js`, and that a dynamic import keeps it out of first-load JS | **Settled 2026-12-02.** The SDK chunk is 129.7 kB gzipped and stays out of first load. Every route grows by 0.2 to 0.3 kB. See the Task 1 section |
| Country through a Next rewrite: PostHog must see the visitor's IP, not Vercel's | Send one event from the live preview and read `$geoip_country_code` |
| Whether a rewrite can strip the `Cookie` header | **Settled 2026-12-02.** A rewrite cannot. `proxy.ts` can, and Khubaib ruled that it does (design section 1). See the Task 1 section |
| That `onRequestError` fires for Server Action errors in 16.4.6 | **Settled 2026-12-02.** It fires, in dev and in a production build. See the Task 1 section |
| That the source-map upload matches the served chunks in our Actions build | One deliberate error on a preview deploy, read the stack in PostHog |
| PostHog free-tier event and exception limits | **Settled 2026-12-02.** 1,000,000 events and 100,000 exceptions a month. See the Task 1 section |

## Decisions for Khubaib

1. **Region:** **US** _(Khubaib, 2026-12-02)_. The hosts are `us.i.posthog.com` and `us-assets.i.posthog.com`. Khubaib first ruled EU, then re-ruled US the same day, before any event was sent: the PostHog project he created is in the US cloud. Claude's recommendation was EU, since client data rules are stricter there. What is sent holds no contact data (see Scrubbing and Identity). One-way door once events exist.
2. **ADR:** this adds a third party that receives usage data. Recommendation: ADR-0015, written as `proposed`, covering the vendor, what is sent and the scrubbing rule. **Accepted** _(Khubaib, 2026-12-02)_.
3. **Consent:** with id-and-role identity and no personal data, a consent banner is left out. Recommendation: confirm that this is acceptable for where the users are, or add `opt_out_capturing_by_default` plus a banner as its own task.
4. **Scope:** the brief does not ask for this, and README lists it under "With more time". Recommendation: a DECISIONS row that moves it into scope, and the README line changes from future work to a built feature.
5. **Dependencies:** `posthog-js`, `posthog-node` and `@posthog/nextjs-config`, pinned exactly. Khubaib adds them.
6. **Proxy path name:** working name `/cf-ingest`.

## Left to the builder

- File layout under `lib/analytics/` and the exact property types.
- The size of the pre-load error queue.
- Test structure, following the repo's rules: a fake sink for unit tests (`tests/log-sink.ts` exists), no network in tests.

## Checked against PostHog's docs on 2026-12-02

- Next.js rewrites as a reverse proxy: the three rewrites, `skipTrailingSlashRedirect`, the middleware matcher warning, and that cookies are forwarded by default. `https://posthog.com/docs/advanced/proxy/nextjs`
- Source maps for Next.js: `@posthog/nextjs-config`, its environment variables and the chunk id check. `https://posthog.com/docs/error-tracking/upload-source-maps/nextjs`

## Verified on 2026-12-02 (Task 1 spike)

Steps 1, 2, 4 and 6 were run and observed. Steps 3 and 5 are desk research only. The spike code was removed and none of it is kept. Raw evidence is in `.superpowers/sdd/2026-12-02-posthog-analytics/task-1-report.md` (git-ignored).

### 1. Bundle size

A dynamic `import('posthog-js')` keeps the SDK out of first-load JS. Every route grows by 0.2 to 0.3 kB gzipped. The SDK sits in its own chunk of 387,668 bytes raw and 129,723 bytes gzipped.

Evidence: `pnpm build` then `pnpm size`, before and after adding a temporary `instrumentation-client.ts`. `/contacts` went from 220.9 to 221.2 kB. `/pipeline` went from 236.8 to 237.0 kB, so it keeps 13 kB of room. `/dev/components` is 244.7 kB and has no budget. Routes that grew by 0.3 kB: `/contacts`, `/contacts/[id]/edit`, `/dev/toast`, `/login` and `/dev/auth`. The rest grew by 0.2 kB. Only the SDK chunk's own file name appears in one root chunk (`0ht7itbzylhph.js`, in `rootMainFiles`), as a lazy loader of the form `Promise.all(["static/chunks/3n7l-tqensz0w.js"].map(...))`. None of the 18 route client-reference manifests lists it (`fix1-chunk-evidence.txt`). The inference, not measured, is that the 0.2 to 0.3 kB is that loader plus the `init` call, and that the SDK downloads only once the import runs. When it runs relative to first paint was not tested. Task 9 should check it in a browser's network panel.

Changes for later tasks: Task 3 can load the SDK with a dynamic import and expects `/pipeline` to land near 237 kB. Task 9 should check the same number after the real code is in.

### 2. Stripping the `Cookie` header

A `next.config.ts` rewrite to an external host cannot drop `Cookie`. It forwards `Cookie` and `Authorization` unchanged. `proxy.ts` can drop them, by returning `NextResponse.next({ request: { headers } })` with the two headers deleted. The external rewrite then sends the cleaned set.

Evidence: the Next docs on rewrites (`node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/rewrites.md`) say nothing about stripping headers, so it was tested. A local echo server on port 4411 received requests through a rewrite. With a rewrite only, it received `cookie: sb-fake-auth-token=FAKESESSION; other=1` and `authorization: Bearer FAKE`. With the `proxy.ts` change, it received neither, and a header set in `proxy.ts` did arrive. Rewrite only: cookie and authorization arrived under both `next dev` and `next build` plus `next start`. With the `proxy.ts` strip: neither arrived under both. Logs: `echo-A.log` (dev), `echo-prod.log` and `echo-fix1.log` (production build). PostHog's own middleware proxy guide does the same thing (`requestHeaders.delete('cookie')`) at `https://posthog.com/docs/advanced/proxy/nextjs-middleware.md`. Next adds `x-forwarded-for` itself when the client sent none: the echo server saw `::1` or `::ffff:127.0.0.1`, the local socket address. But a client-supplied `X-Forwarded-For: 203.0.113.9` reached the echo server unchanged, as `203.0.113.9`, with nothing appended and the socket address dropped (`fix1-curls-output.txt` and `echo-fix1.log`, production build, local `next start`). So a client can choose the forwarded IP through a rewrite, and locally nothing replaces it. Vercel's edge may overwrite the header before Next sees it, which is NOT VERIFIED LIVE. Until that is checked, a visitor could pick their own country.

This contradicted design section 1 as first written, which said the matcher must exclude `/cf-ingest` from `proxy.ts`. If the rewrite is kept, `proxy.ts` must handle `/cf-ingest`: strip the headers and return before the auth and CSP code. If `proxy.ts` must stay out of that path, the route handler variant is the only way to strip. Khubaib ruled on 2026-12-02: `proxy.ts` handles the path and cleans the headers. Design section 1 now says so.

One more observation: `curl -X POST 'http://localhost:4410/cf-ingest/e/?x=t1'` reached the echo server as `/e?x=t1`, and `.../cf-ingest/e/` reached it as `/e`. The trailing slash was dropped, with `skipTrailingSlashRedirect: true` set (`fix1-curls.sh` and `echo-fix1.log`). Task 9 should confirm PostHog accepts the capture path without the slash.

For Task 3: the `proxy.ts` header step should set `x-forwarded-for` from a trusted source (Vercel's own client IP header, since named in design section 1 as `x-real-ip` and checked on the deploy in Task 9) and never pass a client-supplied value through. For Task 9: send one request with a forged `X-Forwarded-For` to the preview deploy and read the country PostHog records.

### 3. Country through the proxy (NOT VERIFIED LIVE: needs a deploy and Khubaib's PostHog login)

Desk research only. PostHog geolocates the client IP it receives. Its proxy reference says to "Forward `X-Forwarded-For` to preserve client IPs for geolocation" and warns that a proxy which does not will show the same location for every user (`https://posthog.com/docs/advanced/proxy/proxy-reference.md`). The Next.js proxy guide does not mention IPs or `X-Forwarded-For` at all (`https://posthog.com/docs/advanced/proxy/nextjs.md`). So whether a rewrite on Vercel carries the visitor's IP is unconfirmed. Locally, Next added `x-forwarded-for` itself when the client sent none, but it passed a client-supplied value through unchanged (see Step 2). That is not proof for Vercel in either direction.

Property names, as listed by PostHog: `$browser`, `$browser_version`, `$os`, `$os_version`, `$device_type`, `$ip` (`https://posthog.com/docs/data/events.md`). GeoIP adds `$geoip_country_code`, `$geoip_country_name` and city and region fields (`https://posthog.com/docs/product-analytics/person-properties.md`). With "discard client IP data" on, PostHog drops `$ip` but keeps the location, because enrichment runs first (`https://posthog.com/docs/privacy/data-collection.md`). `$geoip_disable: true` turns GeoIP off for one event.

Changes for later tasks: Task 4 uses those exact names. Server events (design section 3) set country from `x-vercel-ip-country`, so they do not depend on this. Task 9 must send one browser event from a preview deploy and read `$geoip_country_code` in PostHog. If it shows the server's country, set `X-Forwarded-For` in the `proxy.ts` header step.

### 4. `onRequestError` in 16.4.6

`onRequestError` fires for a Server Action error, in `next dev` and in a production build. The arguments:

- `error`: an `Error` with `name`, `message` and `stack`. A `digest` is present for some and absent for others (see below).
- `request`: `{ path, method, headers }`. `headers` is a plain object. It carried `cookie` when the request had one, seen in `next dev` and in the production build (`fix1-action-cookie-output.txt`). It also carries the `content-security-policy` header set by `proxy.ts`.
- `context`: `{ routerKind: 'App Router', routePath, routeType, renderSource? }`.

Observed by trigger:

| Trigger | `routePath` | `routeType` | `renderSource` | `error.digest` |
|---|---|---|---|---|
| Action called by fetch with `Next-Action` (the form a browser fetch uses, inferred from the header and not tested with a browser) | `/dev/boom` | `action` | `react-server-components-payload` | present |
| Action called by a plain form post (no JavaScript) | `/dev/boom/page` | `render` | absent | absent |
| Server Component render | `/dev/boom-render` | `render` | `react-server-components` | present |
| Route handler | `/dev/boom-route` | `route` | absent | absent |

Next's docs type `context` more loosely than what was observed: they list `renderSource` as always present, plus `'proxy'` as a `routeType` and `revalidateReason` and `renderType` fields (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md`, lines 100 to 118). `renderSource` was missing for two triggers, and `proxy`, `revalidateReason` and `renderType` were never seen.

Evidence: a temporary `instrumentation.ts` logged its arguments for four temporary routes under `app/dev/`. Both dev and the production build gave the same fields.

Changes for later tasks: Task 4 maps `routeType` and `routePath` to properties and must not rely on `renderSource` or `digest`. A no-JavaScript form post shows up as `render`, not `action`. Task 4 must send only an allowlist of request headers, never `request.headers` whole, because it carries the cookie.

### 5. Source maps (NOT VERIFIED LIVE: needs a deploy and Khubaib's PostHog login)

Desk research only (`https://posthog.com/docs/error-tracking/upload-source-maps/nextjs`). `withPostHogConfig` needs `POSTHOG_API_KEY` (a personal API key with write access on error tracking) and `POSTHOG_PROJECT_ID` at build time. `NEXT_PUBLIC_POSTHOG_HOST` is optional and defaults to the US cloud host. Options: `sourcemaps.enabled` (on for production builds), `releaseName`, `releaseVersion` (defaults to the git commit) and `deleteAfterUpload` (default true). The vars must also be set in the hosting project, or production builds upload nothing.

PostHog gives two checks. In error tracking settings, the symbol sets page lists the uploaded maps. In the served production JS, each file ends with a `chunkId` comment. The page does not describe a way to tell, in the UI, that one stack trace was symbolicated. The practical check is to throw a known error and see the original file name and line in the exception.

Changes for later tasks: Task 8 sets both secrets in GitHub Actions and Vercel from piped values. Task 9 confirms with one deliberate browser error on the deploy, the symbol sets page and the `chunkId` comment.

### 6. Free-tier limits

Free each month: 1,000,000 product analytics events and 100,000 error tracking exceptions. The free plan keeps one project and one year of data. Source: `https://posthog.com/pricing.md`, read on 2026-12-02.

Changes for later tasks: none. These are far above what a demo with a few reviewers sends.
