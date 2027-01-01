# Frontend architecture

The implemented path is `index.html` → `src/main.tsx` → `ApiProvider` → `App`. The lightweight
history router retains all auth/UI-kit routes and adds `/home`, `/workspaces`, `/boards`,
`/boards/starred`, `/workspaces/:id` and `/boards/:id`. Static routes precede validated numeric IDs.
Navigation within the authenticated app uses pushState/popstate, including query-only filters.
At startup the shared HTTP client attempts to restore the memory-only access token using the
HttpOnly refresh cookie. Private routes wait, then either load in place or redirect to login with a
validated internal return destination. Normal product routes use the API and never fall back to fixtures.

`app/layouts/CatalogApp` owns the shared shell, navigation, responsive sidebar dialog, profile dialog,
creation flows, theme/language and route composition. Home retains its existing glass identity;
directories use solid kit surfaces/tokens and the supplied six-panel screenshot as task design
reference. Both support English/LTR and Persian/RTL. Document theme/lang/dir apply to portals too.
`AppSidebar` reuses the existing FloatingSidebar. Header search navigates to the board directory;
local directory filters are in the URL with debounced, cancelable API reads. Minor screenshot copy
was adapted to available API fields; assumptions are in the [product reference](product/catalog.md).

`App` routes validated `/boards/:id` paths directly to the Sprint Board route, passing the ID
explicitly and resetting local state when it changes. These paths require a session and preserve
their return destination through login; query parameters cannot switch them to demo mode or another
board. The legacy `/sprint-board?board=<id>` entry and explicit demo route remain available.

`features/catalog` owns workspace/board schemas, DTO mapping, query hooks, directories and overview. The public landing workspace showcase copies the production home dashboard markup into the landing feature and reuses the production sidebar as a static surface.
Home consumes its narrow `catalog.ts` boundary for directory counts and state
components; its own adapter fetches recents. Profile has a dedicated read adapter. Shared entity
icons now support numeric IDs 1–20 without changing IDs 1–16; unknown IDs render a folder while the
original number survives mapping. `features/favorites` owns a small replaceable local preference
adapter and provider, shared across home/directories/details; it never stores board contents.

TanStack Query is the single owner of server state. Keys begin with the current private session
revision and include entity IDs and every filter; per-overview reads include workspace/board IDs.
Each login/account change/logout clears private caches and aborts obsolete work. Successful creates
invalidate account queries; opening a board refreshes recents. Query results never reuse placeholder
results under a new search. A four-request pool bounds overview-only status/activity fan-out, with
individual cache entries and partial errors. Metrics withhold totals unless every board responds.

Shared `api/session.ts` owns memory tokens and session subscriptions. `api/http.ts` only sends bearer
auth for explicit protected configured-origin `/api/` requests, preserves cancellation and coordinates
one token refresh with an optional rotation. It retries unauthorized calls once, distinguishes 403,
rejects account-race responses and does not retry failed writes. Feature schemas validate network
inputs. Signup/reset endpoints and marketing pages are preserved. See [API contract](api-contract.md)
and [known gaps](api-gaps.md).

## Production loading boundaries

The login form and the small Sprint Board route selector load with the app. Keeping the selector
available lets the router start the correct board import without waiting for another script.
Signup, password recovery, each catalog page, each board mode and both sprint reports load
independently. The catalog shell keeps its navigation mounted while page content loads.

The login and recovery illustration reserves its layout and begins loading within 100 CSS pixels
of the viewport. The auth wallpaper starts with the displayed image. A dedicated worker receives
an ImageBitmap and an OffscreenCanvas, draws the original WebGL shader at the same resolution
and responds to resize messages. If transfer or worker startup fails, the same renderer uses a
fresh canvas on the main thread. A browser without WebGL keeps the static image. Unmount and
reduced motion dispose the worker or renderer and remove resize listeners. Reduced motion
keeps that same image and stops the illustration's timer. The Persian font remains scoped by
Unicode range with swap to avoid a font transfer on Latin-only pages.

On direct board visits, `scripts/board-preload.ts` emits preload hints for the selected mode's
static JS and CSS dependencies. The script runs during HTML parsing. It never imports dynamic
children, requests API data, or decides access. A signed-out visitor to a board URL can download
public board code before authentication resolves. Keep this selector aligned with
`SprintBoardRoute` and the path parser. In-app transitions still use Vite's normal imports.
Production CSP must permit the generated inline initializer and same-origin worker for the
optimized paths. Server policy and deployment stay with the infrastructure team.

The board loads creation, CSV import, settings dialogs and task details at first use.
Keeping the details component mounted after it closes preserves drafts for the active board.
Avoid re-exporting deferred dialogs through eagerly imported modules. CSS side effects can
otherwise force a static request. The gallery imports the creation dialog directly.

Vite groups React, query, validation and drag dependencies separately. Login and refresh use
Zod Mini with the same nonempty access validation. Classic validators load with their consumers.
The development gallery and report previews use development-only imports. Log pages and report
styles load on demand. The production Tailwind scan excludes tests and gallery-only sources.
The common chunk collects
shared modules used by at least eight entry points to reduce small preload requests. Keep
the drag group off the login path. See [production checks](testing.md#production-performance-checks).

## Sprint Board local prototype

The lazy `/sprint-board?mode=demo` route reproduces the user-authorized collage using the existing UI kit.
`SprintBoardPage` composes board and task features. Board metadata, columns and sample tasks live in
an isolated fixture; `useDemoSprintBoard` owns their in-memory reducer. Stable column IDs, explicit order
and completion metadata are independent of display labels and colors. Search/sort filters derive
views without mutating membership or changing sprint-wide metrics. No API is added. The refinement uses dnd-kit for board-local drag interactions.

`useBoardFilters` owns the display filters, while `useBoardFocus` owns native refs for search,
navigation, task openers and scroll destinations. The page composes an extracted mobile navigation.
Task openers register by stable task ID; drag handles register by the drag entity ID in a board-local
context. Focus restoration survives a cross-list remount without querying child CSS classes. The
document search shortcut also works when initial focus is on the body and respects open dialogs.

`boards/components/SprintTaskCard.tsx` and its stylesheet own the sprint card presentation. The shared
TaskCard keeps its gallery presentation without a sprint mode. Card detail presentation lives in
`tasks/components/card-details/`. The Card details dialog renders in the browser's top layer and
leaves the board grid, sidebar and scroll position in place. Opening a nested selector keeps it in
the active dialog. Native refs identify task, search and navigation focus targets.

`features/tasks/public-api.ts` is the narrow task boundary used by board code. The Create Task form
shares validation and existing Modal fields between the gallery and the board. TaskDetailsPanel
keeps comment and description drafts by task ID across dismissal and reopening. The board
controller owns saved task content and explicit movement and ordering updates. The assignee and
deadline pickers keep their drafts until a save succeeds or the user dismisses them. Shared
code imports only shared modules and external dependencies.

The theme hook applies existing document tokens before paint. Board layout and typography live in
scoped board styles. Overview container queries respond to the space available beside navigation.
Numeric ratios are isolated for RTL. See [scope and interactions](product/sprint-board.md).

The board drag provider uses the existing reducer only at drop completion. dnd-kit owns sensors,
collisions, keyboard target navigation, overlay and autoscroll; React retains DOM ownership by omitting
its optional optimistic DOM-reparenting plugin. Failed/canceled gestures leave saved local state alone.
Desktop columns grow equally inside a scroll viewport and keep a 216 px minimum; mobile registers
status-strip targets while keeping the single-list presentation. Desktop navigation expands and
collapses inline, reusing FloatingSidebar's icon rail independently of its glass surface. Mobile
navigation composes the same FloatingSidebar inside the existing Modal. Gallery defaults remain intact.

## Existing foundation

The implemented path is `index.html` → `src/main.tsx` → `src/app/App.tsx`, with Tailwind generated by
Vite. App routes `/login`, `/signup`, and `/reset-password` (alias `/forgot-password`) to KarBoard
auth marketing pages (feature `auth`), and `/ui-kit` plus `/ui-kit-glass` to the solid and glass
development showcases; `/` opens the public landing page and unknown paths show a missing-page message.
The landing page reuses production workspace, Kanban, task, sprint, burndown, activity-log,
member, and retrospective components, and copies notification and invitation markup into the
landing feature when the production files depend on session or navigation. Isolated demo adapters
keep those showcases local. Marketing sections use one landing layout system—shared container,
copy measure, and compact/standard/wide preview frames—around those previews without
changing the production component internals. The reuse map is
[landing-component-reuse.md](product/landing-component-reuse.md).
Auth pages share the marble wave background and kit glass controls. `features/auth/api/auth-api.ts`
calls login/register/send-otp/captcha plus password forgot, verify-otp, and reset (Vite proxies
`/api` and `/captcha` to the KarBoard API in local development). A mock adapter remains for unit
tests only. Theme choice is persisted locally. The board and catalog support Persian/RTL.

The galleries share `AdvancedKitExamples` and deterministic fixtures under `src/app/pages/`.
Domain-independent charts, progress, cards, alerts and controlled compositions live under
`src/shared/ui/`. Their props carry data/callbacks, with no feature imports or persistence.
The burndown chart consumes explicit ideal/actual observations and optional estimated values. It
preserves gaps and has keyboard inspection and an accessible data table. It never calculates history
or estimates from task cards. Its typed props, partial label overrides and layout class support reuse
without a provider; see the [consumer contract](../src/shared/ui/README.md#charts-and-progress).

Dialogs use native modal top-layer behavior with explicit Tab wrapping. Nested popups portal into
the dialog element, outside the frosted content panel, so focus containment, viewport coordinates
and layering agree. A shared popup lifecycle and placement hook handle entry, dismissal, focus
return, logical alignment, resize/scroll and visual-viewport collision constraints.

The prior standalone workspace preview has been removed from application routes and source.
An explicitly requested, lazy-loaded `/ui-kit-sidebars` gallery now compares five controlled
full-height navigation configurations, flush against the preview workspace edge. Its composition,
screenshot-sourced identities and synthetic context live under `src/app/pages/sidebar-preview/`.
Shared `navigation/FloatingSidebar` receives links,
groups, workspace/account actions and optional progress through props. The gallery remains synthetic; the authenticated shell separately supplies actual routes and API data. URL parameters retain variant, light/dark theme, selected destination, workspace,
direction and preview viewport across reload and browser history. The initial theme uses the shared
saved-preference/system resolver unless overridden by the URL. The gallery temporarily applies the
selected document tokens (including portaled controls), restores them on unmount and never changes
saved theme preferences. The default route and original galleries are unchanged.
See [the sidebar design guide](product/sidebar-designs.md).

Dependency direction is app → features/shared and features → shared. Shared code cannot import app
or features. App owns composition, future routing/providers and error boundaries. Each feature owns
its components, hooks, API adapters, domain types and pure helpers. Use narrow public boundaries only
when real collaboration requires them; there are no speculative barrels or placeholder components.

Feature adapters validate external data and map DTOs once. Shared UI receives typed data/callbacks
and imports no app/features. Local form input and UI preferences stay outside the server cache.
No additional router, UI framework, form/date library or global client-state library is introduced.
The kit remains the source for fields, buttons, dialogs, menus, feedback and semantic styling tokens.

The application TypeScript project includes DOM/React types. The tooling project includes Bun/Node
and DOM types for browser-side Playwright callbacks. Both use strict, no-emit checks. Vite handles
bundling; Bun owns package installation and TypeScript orchestration. Node runs tools whose supported
behavior is verified under Node. Component tests use jsdom; production browser tests use Vite preview.

App is wrapped in `AppErrorBoundary`, which focuses generic recovery copy, permits retry and
supports Persian RTL/English. Caught render errors are not displayed or logged raw.
React 19 root handlers, browser listeners, terminal query and mutation callbacks and
session/auth adapters feed [one allowlisted reporter](error-monitoring.md). Deployment
configuration, privacy approval and remote verification remain pending.
The Playwright wrapper owns Vite preview directly under Bun and closes it after runner success,
failure or interruption; browser processes run under Node. The workflow adds required local gates
and history validation to CI, pending hosted execution and human activation of branch rules.
See [ADR 0003](decisions/0003-local-compliance.md).

Production UI still requires approved Figma, a browser support policy, agreed API/authentication/
timezone semantics and a test environment. Full system/C4 and sequence diagrams remain team work;
this document describes only the frontend foundation.

## Sprint Board API integration (2026-11-12)

The earlier local-only description above is superseded for the default Sprint Board route. The
existing card/column/dialog/theme/RTL compositions remain; `SprintBoardRoute` selects an explicit
mode and owns filter state. `/sprint-board?board=<integer>` uses real API responses;
`/sprint-board` loads an owned-board chooser. Shared-board links can specify their integer ID directly.
`?mode=demo` alone opts into fixtures, `useDemoSprintBoard` and local reducer interactions. The same
query also opens sample Home, Workspaces, My Boards and Starred Boards pages, plus sprint Burndown
and Retrospective views. Failures in API mode never select demo mode. Unauthenticated `/home`
without `mode=demo` still requires login. The existing login/session is reused.

`src/main.tsx` composes one `ApiProvider` / QueryClient around the application. Feature hooks own
server fetching and mutation/invalidation. Keys include session scope, integer board ID, part and
all server filters. Search is debounced 300 ms, obsolete query signals reach Fetch, and prior list
results are retained only within the same board/session while a replacement request runs. Sort and
other transient filters/selection/dialog/form drafts remain local; server models are not copied into
a reducer. Stable task identity survives refetch; missing selections are reported as removed/filtered.

The request pipeline is UI → feature hooks → `board-api` → shared `apiRequest` → native Fetch.
JSON is validated with focused Zod schemas before DTO adapters map to presentation models. List
writes validate exact strict request fields and wait for server completion, then invalidate only
that board's metadata/lists/status/filter queries. No speculative optimistic order or fake save is
shown. Delete confirms the cascade. Failed writes preserve form input and display errors.

`board-capabilities` separates task/list writes, task completion, checklist management/toggling,
comments and moderation. Owner identity/server dashboard access gates management, with no invented
owner role. The maintainer approved ordinary-member item toggling on 2026-11-21; members may toggle
items and comment while task/list management remains restricted. Controls, drag finish guards and
controllers consume the capabilities. The backend still authorizes every mutation.

Task writes use the narrow `tasks/api.ts` boundary and feature adapters/hooks. Canonical card booleans
and timestamps update cached summaries independently of list membership before refetch. Detail and
comment queries include session/board/card identity and a private prefix, including mutation-created
cache entries without mounted detail observers, so logout clears them too. Details display actual assignee user summaries;
the complete roster is a separate board query independent of cards/filters. Its member_id is never
mapped to assignee_ids without a documented user identity. Forms/details show the full roster and
explain the assignment gate, preserve multiple existing assignees on unrelated saves and allow explicit
[] clearing. There is no single-user replacement picker for API details.

ApiSprintBoardPage composes the existing profile query/ProfileDialog and auth logout boundary into
the board's existing sidebar/topbar. Home uses in-app /home navigation, logout retains board returnTo,
and locale persists across navigation. There is one session/cache/HTTP implementation. Demo retains
its sample profile and local state. See [API gaps](api-gaps.md).

The shared session boundary owns the access token in memory. The browser manages the refresh cookie.
Login, catalog and Sprint Board observe the same session revision. Login, logout and account changes
cancel and remove private queries and reset the mutation cache. Both `meta.private` board queries
and `private`-prefixed catalog
queries are cleared. Public cached data is retained. Protected 401 responses coordinate one refresh
and one retry; rejected refresh or a second 401 expires the session. A 403 retains authentication.
The transport preserves board `ApiError` classification and auth/catalog `ApiHttpError` compatibility,
request cancellation and timeouts. The development proxy remains separate from production serving.

Workspace details are fetched only after board metadata supplies its integer workspace ID, with a
separate session/workspace key. The sidebar uses that response's name rather than a fixture name.
Unavailable workspace details do not block card/list reads. Board/status/filter/workspace response
identities are checked against requested IDs so a server mismatch cannot silently cross cache scopes.
Confirmed list mutation responses update matching cached lists before canonical refetch; failed
requests never optimistically change those lists. Filtered caches retain their own card subsets.

When a new filter request fails, the view can use an explicitly labelled prior successful result
from that same board/session's Query cache. This keeps list drafts and selection state mounted;
it never turns the failed query into success or represents old rows as current filter matches.
Card footers show compact dates in the source offset; full timestamp strings remain unchanged in
models and detail controls. API detail cycle labels use the card's actual nullable sprint number.

## Sprint Board mode boundaries and account transitions — 2026-11-12 follow-up

`SprintBoardRoute` owns locale and a localized Suspense boundary, then imports exactly one mode:
`DemoSprintBoardPage` owns fixture/reducer composition; `ApiSprintBoardPage` owns the chooser,
protected query hooks and adapters. Both reuse `SprintBoardView`. A demo visit does not request the
API composition/schema chunk, and an API visit does not request the fixture/reducer chunk.
The application-wide `ApiProvider` remains mounted once; no additional QueryClient/cache or HTTP
client is created. UI-kit continues to share task forms without importing board API schemas/hooks.

Response/write schemas and date fields import `zod/mini` from the existing pinned Zod package.
Functional constructors keep the same validation at network/form boundaries; the optimization removes
unused validator method and locale code. See [production loading boundaries](#production-loading-boundaries)
for the current chunk configuration and [testing](testing.md) for measurements.

The API composition keys its board subtree by session scope **and** integer board ID. Explicit host
account changes reset local board selection, dialogs and filters along with the existing private-cache
clearing. This prevents transient private UI state from surviving a session switch even if new-account
cache data is immediately available. Login and token refresh use the shared session boundary above.

A failed refresh labels the last available rows without implying that a filter change caused the
failure: confirmed mutations may also be followed by a failed read. Confirmed list fields remain
visible, filtered card subsets survive reconciliation, and retry reissues reads rather than replaying
the write. Forbidden feedback describes the denied action; a list-write denial does not falsely state
that all board access is forbidden. A forbidden board/list read still hides private board content.
Task date input clears obsolete validation feedback when corrected, including restoration of the
already saved full timestamp without a redundant write.

## Reference layout and deadline composition — 2026-11-21

The board keeps the existing glass/theme materials with denser navigation, details and columns.
Tasks own `TaskAssigneesPopover` (shared portal/anchor/popup lifecycle, actual full roster),
`TaskDueDateField` (shared DatePickerPopover plus kit time input) and pure civil-date/offset adapters.
The shared calendar still owns date-only drafts and keyboard navigation; it now accepts surface,
related controls and disabled/apply gating. Async popup commits preserve rejected drafts and restore
focus after pending permissions re-enable the opener. No second calendar, HTTP client, state owner
or dependency was added. See the current [product scope](product/sprint-board.md).
