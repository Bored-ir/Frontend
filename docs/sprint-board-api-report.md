# Sprint Board API implementation report

## A. Implementation summary

Implemented on `feature/sprint-board`, preserving the existing Sprint Board composition, shared
UI kit, desktop/mobile layouts, themes, English/Persian copy, RTL and demo interactions. The default
route uses real API data; `/sprint-board?mode=demo` deliberately enables the local prototype.
Implementation and verification are recorded below. Feature-branch publication is authorized
separately; PR submission, integration merges and deployment remain human decisions.

The referenced workflow, shared HTTP helper, environment module, auth pages and proxy entries were
absent on this branch (also checked the then-current `develop` and `feature/home-page`). The requested shared paths
and `apiRequest()` entry point were created. No existing HTTP or authentication client was replaced.
`AGENTS.md` and README are unchanged. The supplied YAML was found as **KarBoard API.yaml** beside the
frontend repository, rather than inside the directory named in the prompt.

## B. Connected endpoints

All nine operations are implemented with validated responses and mocked tests. Authenticated live
success is not verified. No live writes were performed.

| Method | Endpoint                                  | Consumer                                                            | Test coverage                | Live verification                                        |
| ------ | ----------------------------------------- | ------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| GET    | `/api/boards/`                            | Owned-board chooser; direct shared-board links still supported      | Adapter/schema/browser       | Unauthenticated 401 verified                             |
| GET    | `/api/boards/{board_id}/`                 | Metadata/header/archive/category/background/sprint context          | Schema/adapter/hooks/browser | Authenticated success pending                            |
| GET    | `/api/boards/{board_id}/lists/`           | Ordered lists/cards; search and filters                             | Schema/adapter/query/browser | Unauthenticated 401 verified on board 1; success pending |
| GET    | `/api/boards/{board_id}/filters/`         | Used priorities/categories/story points                             | Schema/browser               | Authenticated success pending                            |
| GET    | `/api/boards/{board_id}/status/`          | Server progress/capacity/sprint timing                              | Schema/browser               | Authenticated success pending                            |
| GET    | `/api/boards/workspaces/{workspace_id}/`  | Real workspace name in sidebar                                      | Adapter/browser              | Authenticated success pending                            |
| POST   | `/api/boards/{board_id}/lists/`           | Create list; preserve failed drafts; confirmed cache reconciliation | Adapter/mutation/browser     | Not attempted                                            |
| PATCH  | `/api/boards/{board_id}/lists/{list_id}/` | Rename/position list; pointer/keyboard/menu controls                | Adapter/mutation/browser     | Not attempted                                            |
| DELETE | `/api/boards/{board_id}/lists/{list_id}/` | Explicit cascading-delete confirmation                              | Adapter/browser              | Not attempted                                            |

## C. API coverage matrix

The [complete 59-operation matrix](api-coverage.md) lists every method/path in the supplied schema.
Counts: **9 integrated but not live-verified**, **36 documented but unused**, **11 deferred because
authentication is out of scope**, **3 blocked by ambiguous/missing contracts** (members, notifications,
notification-read result). Merely having a schema does not count as integration. These classifications
refer to this frontend branch, not to backend implementation completeness.

The live schema's parsed content matched the supplied YAML on 2026-11-12. The only live behavior
probes were unauthenticated reads and a development proxy read, all returning 401. Incomplete or
unexpected responses were not used to invent an alternative contract.

## D. Data-model changes

- Six exact priorities: critical, very_high, high, medium, low, very_low. One configuration owns their
  ordering, English/Persian labels and visual classes. The unrelated UI-kit legacy urgent chip remains
  compatible, but Sprint Board models/forms/schemas cannot use urgent.
- Authoritative integer task/list/board/workspace/user IDs. Existing string-based presentation props
  use reversible decimal strings. Card keys are derived with `formatTaskKey(id)` as `KB-{id}`.
  Drag identities are namespaced to avoid collisions between lists and tasks with the same integer ID.
- One category string per task; API category/filter values come from server responses.
- ISO date-time strings preserve offsets, nullability and original timestamps. Date display uses the
  source offset; forms require explicit time/offset, and unrelated edits preserve existing dates.
- Nonnegative integer story points; null and zero retain distinct meanings.
- List types todo/in_progress/review/done/custom are explicit. Name and position never define completion.
  Initial mobile selection uses the in_progress type, with a valid-list fallback after deletion.
- Removed unused fabricated project/sprint IDs; workspace IDs and current sprint numbers are explicit.
  Assignee summaries do not invent roles, memberships, avatars or current-user identity.

## E. Architecture changes

One application QueryClient owns server data. Feature keys include session scope, board ID and all
server filter parameters; workspace queries include session/workspace IDs and wait for board metadata.
Search is debounced and superseded request signals reach Fetch. Query responses are checked against
requested resource IDs. Filters, selection, dialogs and form drafts remain local UI state.

`apiRequest()` uses native Fetch with JSON, query serialization, credentials include, optional Bearer
provider, cancellation, 15-second default timeout, empty/204 handling and structured errors. Public
requests do not consult the token provider. No token storage or refresh implementation was added.
401 clears/cancels private caches and disables protected fetching; 403 preserves the session and shows
permission failure. Forbidden/missing board reads hide stale board content.

Zod validates consumed responses and strict list-write DTOs. Explicit adapters own snake_case to
camelCase mapping. Confirmed list responses reconcile matching caches, retaining each filtered card
subset; then only that board is invalidated. Failed requests do not optimistically change server data.
A failed new filter can display an explicitly labelled prior successful result from Query's cache,
keeping drafts mounted without copying server data into a reducer or claiming filter success.

API/demo capabilities control task mutations. My Work uses the authenticated cards endpoint in API
mode. The demo reducer retains local creation, editing, duplicate forms, comments, checklist and
movement. Vite keeps
its existing settings and gains the requested /api and /captcha development proxies; these do not
configure production CORS, CSRF or authentication.

## F. Backend gaps

[api-gaps.md](api-gaps.md) records operation/request/result/permission needs for task creation,
updates, deletion, duplication, card movement/reordering, checklist CRUD/order and comment reads/writes.
It also records current-user/capability integration, formal member/notification schemas, computed string
field semantics, cookie/CSRF verification and concurrent list-position behavior.

The existing list endpoints explicitly cannot persist cards. API mode reports task operations
unavailable rather than returning local/fake success. Members cannot be safely integrated from the
prose-only response without an agreed envelope and field/nullability definitions. Login remains deferred.

## G. Changed files

- Shared transport/session/cache/environment: `src/shared/api/`, `src/shared/config/env.ts`.
- App composition/routing: `src/main.tsx`, `ApiProvider`, `SprintBoardRoute`, existing SprintBoard view.
- Board schemas/adapters/hooks/demo facade/capabilities and status/filter/error/delete compositions.
- Task types, priority config, derived key/date helpers, single-category/integer/date-time controls,
  cards and read-only API details. Existing shared UI primitives remain in use.
- HTTP/schema/adapter/query/form/demo tests and mocked browser cases. Existing demo browser routes
  deliberately opt into demo mode and use the updated integer identities.
- Exact package pins and Bun lockfile; environment example and Vite configuration. Only TanStack Query
  and Zod were added directly. Empty reservation markers were removed from newly populated directories.
- Contract/workflow/coverage/gaps/dependency/architecture/product/testing records. No backend changes.

## H. Verification results

See [testing.md](testing.md) for commands, final counts, timings, environment, bundle measurements,
aggregate failures and focused reruns. Static verification, mocked tests and live verification are
reported separately. The advisory check reports an existing moderate minimatch issue in the lint
chain; no broad upgrade or audit suppression was applied. Real login → action → result E2E remains
blocked by deferred authentication and an unavailable isolated authorized backend environment.

## I. Remaining work

1. Obtain backend agreement for member/notification response schemas and string computed fields.
2. Integrate the separately authorized login/current-user lifecycle and agreed cookie/CSRF mechanism;
   use the existing in-memory provider/cache invalidation seam without persistent token storage.
3. Obtain missing card/checklist/comment APIs and authorization/concurrency semantics; replace disabled
   API capabilities with tested persistent adapters when contracts exist.
4. Verify authenticated reads and list mutations against an isolated authorized environment, including
   permissions, order collision behavior, archive rules and malformed response discrepancies.
5. The stability follow-up now passes the full local aggregate (120/120 browser cases); see testing.md
   for retained failure evidence and fixes. The lint-chain advisory still needs a compatible upstream
   fix or reviewed major-version decision. Validate other browsers/platforms and real integrated flows.
6. Human review, teammate approval and release decisions remain required.

## J. Develop compatibility review (2026-11-13)

Fetched `origin/develop` at `d146c96` before publication. It now contains the login feature and its
own `src/shared/api/http.ts` and `src/shared/config/env.ts`; those additions postdate the implementation
baseline `f08edf1`. Sprint Board and login have not yet been integrated or verified together.

When preparing the human-reviewed merge into `develop`:

- Preserve both login routing/root redirection and the lazy Sprint Board route in `src/app/App.tsx`.
- Reconcile the shared transport once. Login currently imports `ApiHttpError` and calls generic
  `apiRequest<LoginResponseDto>()`; Sprint Board uses `ApiError`, unknown responses with runtime
  validation, protected-request handling, cancellation, timeout and session-scoped cache clearing.
  Selecting either helper wholesale would break the other feature. Adapt the auth consumer and
  preserve its error behavior while retaining the protected-data guarantees.
- Connect the login adapter's in-memory access-token provider to `setTokenProvider()` and call it
  on account/logout changes. The existing login token variables do not connect automatically to
  Sprint Board's session/cache lifecycle. Verify cookie/CSRF behavior against the agreed contract.
- Combine the dependency manifests/lockfile, environment/proxy configuration and shared API,
  architecture and dependency records; retain develop's `motion` dependency for its login animation.
  Regenerate the combined lockfile with pinned Bun rather than selecting one branch's graph.
- Run the aggregate against the resolved combination and real isolated login-to-board flows when
  the backend prerequisites are available. Passing this feature branch's mocked tests does not
  establish a conflict-free or authenticated integrated merge.
