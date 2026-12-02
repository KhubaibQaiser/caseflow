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
- `proxy.ts` must not handle that path: its matcher gets the path added to the negative lookahead. Otherwise the auth redirect swallows the capture requests while the static files still load, which looks connected and sends nothing.
- **The proxy must not forward the session cookie.** PostHog's guide says rewrites forward all headers, cookies included. The capture path strips `Cookie` and `Authorization` before the request leaves. If a rewrite cannot strip headers, the path becomes a small route handler that forwards the body with a clean header set. This is settled in Task 1 by test, before anything else is built.
- Region (US or EU) is a decision for Khubaib, item 1.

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
| Size of `posthog-js`, and that a dynamic import keeps it out of first-load JS | `pnpm size` before and after on a spike branch |
| Country through a Next rewrite: PostHog must see the visitor's IP, not Vercel's | Send one event from the live preview and read `$geoip_country_code` |
| Whether a rewrite can strip the `Cookie` header | Read the proxied request in a test. Fall back to a route handler |
| That `onRequestError` fires for Server Action errors in 16.4.6 | A failing action in a test app route under `/dev` |
| That the source-map upload matches the served chunks in our Actions build | One deliberate error on a preview deploy, read the stack in PostHog |
| PostHog free-tier event and exception limits | PostHog's pricing page, read at build time |

## Decisions for Khubaib

1. **Region:** **US** _(Khubaib, 2026-12-02)_. The hosts are `us.i.posthog.com` and `us-assets.i.posthog.com`. Khubaib first ruled EU, then re-ruled US the same day, before any event was sent: the PostHog project he created is in the US cloud. Claude's recommendation was EU, since client data rules are stricter there. What is sent holds no contact data (see Scrubbing and Identity). One-way door once events exist.
2. **ADR:** this adds a third party that receives usage data. Recommendation: ADR-0015, written as `proposed`, covering the vendor, what is sent and the scrubbing rule. Only Khubaib accepts it.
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
