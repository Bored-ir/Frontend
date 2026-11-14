# Frontend architecture

The implemented path is `index.html` → `src/main.tsx` → `ApiProvider` → `App`. The lightweight
history router retains all auth/UI-kit routes and adds `/home`, `/workspaces`, `/boards`,
`/boards/starred`, `/workspaces/:id` and `/boards/:id`. Static routes precede validated numeric IDs.
Navigation within the authenticated app uses pushState/popstate, including query-only filters, to
preserve the memory-only JWT session. Reloading a private route presents a login gate with a validated
internal return destination. Normal product routes use the API and never fall back to fixtures.

`app/layouts/CatalogApp` owns the shared shell, navigation, responsive sidebar dialog, profile dialog,
creation flows, theme/language and route composition. Home retains its existing glass identity;
directories use solid kit surfaces/tokens and the supplied six-panel screenshot as task design
reference. Both support English/LTR and Persian/RTL. Document theme/lang/dir apply to portals too.
`AppSidebar` reuses the existing FloatingSidebar. Header search navigates to the board directory;
local directory filters are in the URL with debounced, cancelable API reads. Minor screenshot copy
was adapted to available API fields; assumptions are in the [product reference](product/catalog.md).

`features/catalog` owns workspace/board schemas, DTO mapping, query hooks, directories, overview and
board landing page. Home consumes its narrow `catalog.ts` boundary for directory counts and state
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
supports Persian RTL/English. Caught render errors are not displayed or logged raw. Reporting
transport remains pending an agreed service and tested sanitization; no account is provisioned.
The Playwright wrapper owns Vite preview directly under Bun and closes it after runner success,
failure or interruption; browser processes run under Node. The workflow adds required local gates
and history validation to CI, pending hosted execution and human activation of branch rules.
See [ADR 0003](decisions/0003-local-compliance.md).

Production UI still requires approved Figma, a browser support policy, agreed API/authentication/
timezone semantics and a test environment. Full system/C4 and sequence diagrams remain team work;
this document describes only the frontend foundation.
