# PostHog analytics and exception reporting: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Report every unexpected exception (browser and server, with readable stack traces) and track the critical user journeys in PostHog US, without sending contact data.

**Architecture:** One central catch per runtime: global handlers in `instrumentation-client.ts`, `onRequestError` in `instrumentation.ts`, and a PostHog sink behind the existing `lib/logger.ts`. Events travel through a path on our own domain that Next forwards to PostHog, so the CSP stays `connect-src 'self'`. Every report passes one `scrub` function first.

**Tech stack:** Next 16.4.6, React 19.3.1, `posthog-js`, `posthog-node`, `@posthog/nextjs-config`, Vitest, Playwright.

**Spec:** `docs/specs/2026-12-02-posthog-analytics-design.md`. Read it with this plan.

## Global constraints

- PostHog region is **US** (re-ruled from EU by Khubaib, 2026-12-02): `https://us.i.posthog.com`, `https://us-assets.i.posthog.com`, UI host `https://us.posthog.com`.
- Never sent: names, emails, phone numbers, note text, matter text, search text, the session cookie, an IP address stored as a property. Sent: ids, codes, statuses, counts, booleans, route patterns.
- A person is the Supabase user id plus `role`. Nothing else is set on a person.
- First-load JS stays at or under 250 kB per route (`pnpm size`). `posthog-js` is never a static import.
- With `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` unset, nothing is installed and one line says so. Unit, integration and e2e tests run this way. No test touches the network.
- A reporting failure never throws into app code and is never reported to itself.
- Agents cannot add dependencies or set secrets. Steps marked **Khubaib** are his.
- Unit tests run only as `pnpm test`. Never bare `vitest`: it wipes the local database.
- Front-end structure rules hold: no logic in component files, hooks in `use-*.ts`.
- Each task is one PR: failing test first, fresh review, merge commit, README and docs in the same PR when behaviour changes.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review focus

Each line has a test in the task that owns the code.

1. **An error message that quotes user input** (a parser error with a contact's name in it) must reach PostHog as the error's name only. Task 2.
2. **The session cookie on a capture request** must not be in the request that leaves for PostHog. Task 3.
3. **An error thrown before the SDK has loaded** must still be reported once it loads, and a flood of them must not grow memory without limit. Task 5.
4. **PostHog unreachable or blocked** must leave every screen and every save working, with no unhandled rejection. Tasks 4 and 5.
5. **Sign-out, then a second user on the same browser** must not have the second user's events attached to the first. Task 5.

## File structure

| File | Responsibility |
|---|---|
| `lib/analytics/events.ts` | Event names and the property type of each event |
| `lib/analytics/scrub.ts` | `scrub`: what of an error and its context may leave the machine |
| `lib/analytics/config.ts` | Reads and validates the public token and hosts. One place decides "reporting is off" |
| `lib/analytics/server.ts` | `server-only`. The `posthog-node` client, `trackServer`, `reportServerError`, the server log sink |
| `lib/analytics/client.ts` | Lazy SDK loader, the pre-load queue, `track`, `identify`, `reset`, the browser log sink |
| `instrumentation.ts` | `register`, `onRequestError` |
| `instrumentation-client.ts` | Global handlers only |
| `components/use-pageview.ts` | Sends `$pageview` with the route pattern, on first load and on each route change |
| `next.config.ts`, `proxy.ts` | Rewrites, matcher |

---

### Task 0: Decisions into the docs, dependencies, secrets

**Files:** create `docs/adr/0015-posthog-analytics.md` (status `proposed`), modify `docs/adr/README.md`, `docs/DECISIONS.md` (row 46), `docs/PLAN.md` (a Task 28 row pointing here).

- [ ] **Step 1:** Write ADR-0015 as `proposed`: vendor and region, what is sent and never sent, the scrubbing rule, the three approaches from the spec. Only Khubaib accepts it.
- [ ] **Step 2:** DECISIONS row 46: analytics and exception reporting move into scope (Khubaib, 2026-12-02), region US, identity is user id and role, no consent banner _(assumption: flips if Khubaib wants one, see spec decision 3)_.
- [ ] **Step 3 (Khubaib):** `pnpm add -E posthog-js posthog-node @posthog/nextjs-config`, commit `package.json` and the lockfile.
- [ ] **Step 4 (Khubaib):** create the PostHog US project. Set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `POSTHOG_API_KEY` (personal key, error-tracking write) and `POSTHOG_PROJECT_ID` with `gh secret set` and `vercel env add` from piped values. Never paste them in chat.
- [ ] **Step 5:** Add the three names, with no values, to the env template and to RUNBOOK's environment table.

### Task 1: Settle the six unknowns

A spike on a throwaway branch and a preview deploy. Its output is a section "Verified on <date>" appended to the spec, and changes to later tasks if an answer differs. No product code is kept from it.

- [ ] **Step 1:** `pnpm size` before and after a dynamic `import('posthog-js')` in `instrumentation-client.ts`. Expected: no route's first-load number changes. Record the SDK chunk's size.
- [ ] **Step 2:** Check whether a `next.config.ts` rewrite can drop the `Cookie` header on the way out. Read `node_modules/next/dist/docs/` for rewrites first. Settled 2026-12-02: it cannot, `proxy.ts` can, and Khubaib ruled that `proxy.ts` does it (see Task 3).
- [ ] **Step 3:** On a preview deploy, send one event through the proxy path and read its country in PostHog. Expected: the visitor's country, not the server's. If wrong, find the forwarded-IP setting in PostHog's proxy docs and record it.
- [ ] **Step 4:** Throw from a Server Action under `/dev` and confirm `onRequestError` receives it in 16.4.6, with which `context` fields.
- [ ] **Step 5:** Throw one deliberate browser error on the preview deploy and confirm PostHog shows original file names and lines.
- [ ] **Step 6:** Read PostHog's pricing page for the free event and exception limits. Record them and the date.

### Task 2: Events, scrub and config (pure code)

**Files:** create `lib/analytics/events.ts`, `scrub.ts`, `config.ts` and a test beside each.

**Interfaces (produces):**

```ts
// events.ts
export type AnalyticsEvents = {
  signed_in: { role: Role };
  signed_out: { role: Role };
  session_expired: { role: Role };
  sign_in_failed: { code: string; status: number | null };
  list_searched: { queryLength: number; resultCount: number };
  filters_applied: { groups: string[]; valueCount: number; resultCount: number };
  sort_changed: { key: string; direction: 'asc' | 'desc' };
  page_changed: { page: number; pageSize: number };
  quick_view_used: { view: string };
  contact_created: { status: Status; hasEmail: boolean; hasPhone: boolean; hasFollowUp: boolean };
  contact_updated: { status: Status; hasEmail: boolean; hasPhone: boolean; hasFollowUp: boolean };
  edit_conflict_shown: Record<string, never>;
  follow_up_rescheduled: { daysFromToday: number; wasOverdue: boolean };
  note_added: { characterCount: number; hasFormatting: boolean };
  contact_moved: { from: Status; to: Status; by: 'menu' | 'drag'; input: 'pointer' | 'keyboard' };
  move_failed: { from: Status; to: Status; code: string };
  move_retried: { from: Status; to: Status };
  viewer_blocked: { action: string };
  warning_logged: { operation: string };
};
export type EventName = keyof AnalyticsEvents;

// scrub.ts
export type ScrubbedError = { name: string; message: string; stack: string | undefined };
export function scrub(cause: unknown): ScrubbedError;
export function scrubContext(context: LogContext | undefined): LogContext;

// config.ts
export type AnalyticsConfig = { token: string; apiHost: string; uiHost: string } | null;
export function analyticsConfig(): AnalyticsConfig; // null means reporting is off
export const INGEST_PATH: string; // the proxy path, one constant
```

- [ ] **Step 1: Failing tests** in `scrub.test.ts`:
  - `scrub(new Error('Unexpected token in "Maria Lopez"'))` has `message === 'Error'` and keeps the stack.
  - `scrub(new DataError('conflict'))` keeps the message.
  - a Postgres-shaped error with `code: '22001'` keeps `code` and drops `message`, `details`, `hint`; with `code: '23505'` it keeps `message`.
  - `scrub('a string')`, `scrub(null)` and `scrub({})` return a name and never throw.
  - `scrubContext` drops any value longer than 64 characters.
- [ ] **Step 2: Failing tests** in `config.test.ts`: no token returns `null`; a token returns the US hosts with `apiHost === INGEST_PATH`.
- [ ] **Step 3:** Run `pnpm test lib/analytics`. Expected: FAIL, modules not found.
- [ ] **Step 4:** Implement the three modules. The message allowlist is by class (`DataError` and the app's own error classes), never by pattern on the text.
- [ ] **Step 5:** `pnpm test`, `pnpm typecheck`, `pnpm lint`. Expected: PASS. Commit.

### Task 3: Transport

**Files:** modify `next.config.ts`, `proxy.ts`. Create `lib/analytics/forward-headers.ts`. Tests: the existing `proxy.test.ts` and `next.config.test.ts` at the repo root, and a unit test beside `forwardHeaders`.

**Consumes:** `INGEST_PATH`.

Ruling _(Khubaib, 2026-12-02, after Task 1)_: `proxy.ts` handles `/cf-ingest` and cleans the headers. No route handler. It must not break the app. See spec section 1 and "Verified on 2026-12-02".

- [ ] **Step 1: Failing unit tests for the matcher:** Next needs matcher values to be static literals, so `config.matcher` holds the literal `'/cf-ingest/:path*'` and cannot use `INGEST_PATH`. The test builds its paths from `INGEST_PATH`, which catches the two drifting apart. It matches `${INGEST_PATH}/e/`, `${INGEST_PATH}/flags/` and `${INGEST_PATH}/static/array.js` (a `.js` path the current matcher skips), still matches `/contacts`, and still skips `/_next/static/x.js` and `/favicon.ico`.
- [ ] **Step 2: Failing unit tests for the headers:** `forwardHeaders(incoming: Headers): Headers` in `lib/analytics/forward-headers.ts` returns only allowlisted headers. It keeps `Content-Type`, `Content-Encoding`, `User-Agent`, `Accept` and `Accept-Encoding`. It drops `Cookie`, `Authorization`, `Referer`, `Origin`, `Accept-Language`, an incoming `X-Forwarded-For` and any unlisted header. It sets `X-Forwarded-For` from `x-real-ip` when that is present and sets no visitor-chosen value when it is absent (Next may then add the socket address itself, as the spike saw). No test touches the network.
- [ ] **Step 3: Failing tests in `proxy.test.ts`:** a request to `${INGEST_PATH}/e/` with a session cookie and no sign-in gets a pass-through response (no redirect to `/login`, no `Content-Security-Policy` header), and the request headers it passes on hold no `cookie` or `authorization`. The branch runs before the `/dev` and sign-in code. With no token set (`analyticsConfig()` is `null`) the branch is off and the same request is handled as today, a redirect to `/login`. Every existing case in `proxy.test.ts` stays as it is and still passes.
- [ ] **Step 3b: Failing tests for the config and the trailing slash:** in `next.config.test.ts`, `rewrites()` is empty with no token and has the three entries in order with a token. In `proxy.test.ts`, a request to `/contacts/` still answers with a 308 to `/contacts` (query kept), and `/` and `${INGEST_PATH}/e/` are not redirected. `skipTrailingSlashRedirect: true` is global and would otherwise stop that redirect for the whole app, so `proxy.ts` reproduces it for every path outside `/cf-ingest` _(Claude's proposal, to meet Khubaib's "must not break the app")_.
- [ ] **Step 4:** Add the branch at the top of `proxy()` (before `buildCsp`), gated on `analyticsConfig()`, the trailing-slash redirect, the second matcher entry, and the three rewrites as a plain array (the `afterFiles` phase, which runs after `proxy.ts`) in the order PostHog's guide gives (static, array, catch-all) with the US hosts and `skipTrailingSlashRedirect: true`. Rewrites are added only when `analyticsConfig()` is not `null`.
- [ ] **Step 5:** Run the tests and the gate. Expected: PASS. `tests/e2e/csp.spec.ts` and the rest of the e2e suite pass unchanged in CI: the CSP and every other path must not change in this task.

### Task 4: Server reporting

**Files:** create `lib/analytics/server.ts`, `instrumentation.ts`, tests beside them.

**Consumes:** `scrub`, `scrubContext`, `analyticsConfig`, `AnalyticsEvents`, `LogSink` and `setLogSink` from `lib/logger.ts`.

**Interfaces (produces):**

```ts
// lib/analytics/server.ts ('server-only')
export type RequestInfo = { userAgent: string | null; country: string | null };
export function trackServer<E extends EventName>(
  event: E, props: AnalyticsEvents[E], who: { userId: string; role: Role } | null, request: RequestInfo,
): Promise<void>; // resolves after the flush, never rejects
export function reportServerError(
  cause: unknown, where: { routePath: string; routeType: string; method: string }, who: { userId: string; role: Role } | null,
): Promise<void>;
export const serverSink: LogSink;
/** Reads the user agent and Vercel's country header from `headers()`. Call it inside a Server Action or a render. */
export function requestInfo(): Promise<RequestInfo>;

// instrumentation.ts
export function register(): void;
export const onRequestError: Instrumentation.onRequestError;
```

- [ ] **Step 1: Failing tests** with a fake PostHog client injected:
  - `reportServerError` sends one exception whose message is scrubbed and whose properties include `runtime: 'server'`, `routePath`, `routeType`.
  - `serverSink.error` sends an exception with `operation`; `serverSink.warn` sends `warning_logged`, not an exception.
  - the fake client's `capture` throwing or rejecting makes none of the three functions throw or reject (Review focus 4).
  - `trackServer` sets `$browser`-style properties from `userAgent` and `$geoip_country_code`-style from `country` only as the names Task 1 Step 3 confirmed.
  - with `analyticsConfig()` null, `register()` installs nothing and writes one console line.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `register()` and `onRequestError` run in the Node and the Edge runtime: import `posthog-node` only when `process.env.NEXT_RUNTIME === 'nodejs'`, as Next's instrumentation docs show, and do nothing in Edge. One client per server instance. Every send is awaited with a flush before the function returns. The console sink keeps running beside the PostHog sink.
- [ ] **Step 4:** Gate. Expected: PASS. Commit.

### Task 5: Browser reporting

**Files:** create `lib/analytics/client.ts`, `instrumentation-client.ts`, `components/use-analytics-identity.ts`, `components/use-pageview.ts`, tests beside them. Modify the app shell to call the two hooks.

**Interfaces (produces):**

```ts
// lib/analytics/client.ts
export function track<E extends EventName>(event: E, props: AnalyticsEvents[E]): void; // never throws
export function reportError(cause: unknown, context?: LogContext): void;
export function identify(userId: string, role: Role): void;
export function reset(): void;
export const browserSink: LogSink;
export const QUEUE_LIMIT = 50;
```

- [ ] **Step 1: Failing tests** with the SDK import stubbed:
  - an `error` event and an `unhandledrejection` fired before the SDK resolves are sent once it resolves, scrubbed (Review focus 3).
  - 60 errors before load leave 50 queued, the oldest dropped.
  - the SDK import rejecting (blocked) leaves `track` and `reportError` as no-ops that do not throw, and adds no unhandled rejection (Review focus 4).
  - `identify('u1','admin')`, then `reset()`, then `track(...)`: the event after reset carries no `u1` (Review focus 5).
  - SDK init options: `api_host === INGEST_PATH`, autocapture off, session recording off, `person_profiles: 'identified_only'`, a `before_send` that applies `scrub`.
  - `usePageview` on `/contacts/abc` with params `{ id: 'abc' }` sends `$pageview` with `route: '/contacts/[id]'`, once on first load and once per path change, and nothing when only the query string changes. The pattern is rebuilt from `usePathname()` and `useParams()` by replacing each param value with its name in brackets. `onRouterTransitionStart` is not used: in 16.4.6 it receives the destination URL only, and it does not fire on first load.
  - the identity hook sends `session_expired` with the role, then `reset()`, when `components/use-session-expired.ts` reports expiry.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The SDK loads with `import('posthog-js')` after the `load` event or first idle callback. `use-analytics-identity.ts` calls `identify` when the viewer is known and `reset` on sign-out and on session expiry (`components/use-session-expired.ts` is where expiry is seen).
- [ ] **Step 4:** Gate plus `pnpm build && pnpm size`. Expected: PASS, no route's first-load size up by more than 1 kB.

### Task 6: Server-side events

**Files:** modify `features/contacts/actions.ts`, `features/auth/actions.ts`, `app/(app)/pipeline/page.tsx`, `app/(app)/contacts/[id]/(detail)/page.tsx`, `features/pipeline/use-board-moves.ts`, `features/pipeline/use-board-drag.ts`. Tests: `features/auth/actions.test.ts` exists. `features/contacts/actions.test.ts` is **new**: it mocks `assertPermission`, `lib/data/mutations` and `trackServer`, the way `features/pipeline/actions.test.ts` mocks its dependencies.

**Consumes:** `trackServer`, `requestInfo`.

**Where each event's inputs come from:**

- `who` is the viewer the action already resolved through `assertPermission`. `request` is `await requestInfo()`.
- `signed_in`: the role is read from `profiles` after the session is set. `signInAction` and `signOutAction` end in `redirect()`, which throws, so tracking is awaited **before** the redirect. `signed_out` reads the viewer before the session is cleared.
- `follow_up_rescheduled`: `wasOverdue` needs the previous date. Read it with `getLiveContact`, the way `updateContactAction` already does (`features/contacts/actions.ts:84`), before the write.
- `contact_moved` and `move_failed`: `from` is the status `getLiveContact` returns before the write.

- [ ] **Step 1: Failing tests,** one per action, with `trackServer` mocked:
  - `createContactAction` success calls `trackServer('contact_created', { status, hasEmail, hasPhone, hasFollowUp }, …)` and no property holds the name, email or phone.
  - `updateContactAction` success sends `contact_updated`; a version conflict sends `edit_conflict_shown`.
  - `moveContactAction` success sends `contact_moved` with `from`, `to`, `by`, `input`; a failure sends `move_failed` with the result code.
  - `rescheduleAction` sends `follow_up_rescheduled`; `addNoteAction` sends `note_added` with `characterCount` and no text.
  - `signInAction` success sends `signed_in`; a failure sends `sign_in_failed` with code and status only; `signOutAction` sends `signed_out`.
  - a validation failure or a permission failure sends no success event.
- [ ] **Step 2:** `moveContactAction(id, to, how)` gains a third argument `how: { by: 'menu' | 'drag'; input: 'pointer' | 'keyboard' }`. Thread it from where it is known:
  - `features/pipeline/use-board-drag.ts:199` calls `onMove(id, to)` on a drop. It passes `{ by: 'drag', input }`. `input` is `'keyboard'` when the drag was started by the keyboard sensor and `'pointer'` otherwise: read it from the drag operation's activator event in `onDragEnd`, and confirm the field's name in the installed `@dnd-kit/dom` 0.5.3 type declarations before writing the test.
  - `features/contacts/detail/move-menu.tsx` widens its `onMove` prop from `(to)` to `(to, how)` and passes `{ by: 'menu', input }`. It already knows how the menu was opened (its `opened` state, set from the click's `detail`, where `0` is the keyboard). `ContactDetailView`'s `onMove` prop type widens the same way.
  - `features/pipeline/use-board-moves.ts:42` widens `onMove` to `(id, to, how)` and passes it through, including on Retry.
  - `app/(app)/pipeline/page.tsx:70` passes the action directly, so it needs no change beyond the type. `app/(app)/contacts/[id]/(detail)/page.tsx:51` binds `id` and keeps working.
  - `how` is validated with Zod in the action like every other input.
- [ ] **Step 3:** Implement. Tracking runs after the write and its result never changes the action's return value.
- [ ] **Step 4:** Gate. Expected: PASS.

### Task 7: Browser-side events

**Files:** modify the hooks that own each action: `features/contacts/use-list-query.ts` (search, sort, page, quick view, filters applied), `features/pipeline/use-board-moves.ts` (`move_retried`), and the hook behind each disabled Viewer control (`viewer_blocked`). No component file changes.

**Consumes:** `track`.

**Where things live:**

- `resultCount` is not in `use-list-query.ts`, which only owns URL state. The count arrives with the server render. `list_searched` and `filters_applied` are sent from the hook that receives the rendered total (find it from `features/contacts/list/contacts-view.tsx`), when the total for a new query arrives.
- `viewer_blocked`: `components/ui/button.tsx` is the one shared primitive that handles a `disabledReason` (line 82). Send the event there once when a blocked button is activated, with the action name passed in by a new optional prop. `git grep disabledReason` lists the callers that must pass the name. Since `button.tsx` is a component file, the call goes through a `use-*.ts` hook.

- [ ] **Step 1: Failing tests** in each hook's test file with `track` mocked:
  - a search for `maria` sends `list_searched` with `queryLength: 5` and the text nowhere in the call.
  - Apply in the filters panel sends one `filters_applied`; changing a draft sends none.
  - sort, page and quick view each send their event once per change, not on mount and not on Back or Forward restoring the same state.
  - Retry on a failed move sends `move_retried`.
  - a Viewer activating a disabled Move or Edit sends `viewer_blocked` with the action name.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Gate and `pnpm size`. Expected: PASS.

### Task 8: Source maps and the deploy guard

**Files:** modify `next.config.ts`, `.github/workflows/deploy.yml`, `.github/workflows/ci.yml`.

- [ ] **Step 1:** Wrap the config with `withPostHogConfig` only when `POSTHOG_API_KEY` and `POSTHOG_PROJECT_ID` are set, with `host` the US UI host and `deleteAfterUpload: true`.
- [ ] **Step 2:** The deploy workflow's guard job fails when any of the three variables is missing for production. Add the step, and a comment saying why CI and previews may run without them.
- [ ] **Step 3:** After the build in the deploy job, assert no `.js.map` file is left in the output. Expected on a first run without the wrapper: the assertion is the failing test.
- [ ] **Step 4:** `pnpm size` in CI must be unchanged by the wrapper. If the injected chunk ids change the numbers, record the new ones in RUNBOOK.

### Task 9: Docs and the live check

- [ ] **Step 1:** README: move "Error tracking and analytics" out of "With more time" into one line under the quality paragraph. Keep the README to one page.
- [ ] **Step 2:** RUNBOOK: replace the "To add a tracker" paragraph with how it works now, the env names, the off state, and how to find an error in PostHog. REVIEWER-GUIDE section 7: drop the item. `lib/logger.ts` header: the two instrumentation files now exist.
- [ ] **Step 3:** After the deploy, on the live site: open `/contacts`, search, move a card, then visit a `/dev`-free failing path Task 1 chose. This is the first real POST with a body through the cleaned headers, and the first without `Origin` or `Referer`: confirm PostHog accepts it, and that `/contacts/` still redirects to `/contacts`. Send one request with a forged `X-Forwarded-For` and check the country is still the real one. In PostHog confirm the events, the country and browser on them, one exception with original file names, and that no event holds a name, email, phone or search text. Record what was seen, with the date, in the PR.
- [x] **Step 4:** Ask Khubaib to accept or reject ADR-0015. Done early: Khubaib accepted it on 2026-12-02.

## Order

Task 0 and Task 1 first. Task 2 next: every later task consumes it. Then Tasks 3, 4 and 5 can run in parallel (different files). Task 6 needs 4, Task 7 needs 5. Task 8 can start after Task 0. Task 9 is last.
