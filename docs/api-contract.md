# Consumed KarBoard API contract

Baseline: supplied **KarBoard API.yaml**, OpenAPI 3.0.3, API 1.0.0, 59 operations.
The [live schema](https://api.karboard.fpna.ir/api/schema/) was fetched on 2026-11-12 and its parsed
content matched the supplied file exactly. [Swagger](https://api.karboard.fpna.ir/api/docs/) remains
an inspection aid. Authenticated responses and mutations are **not live-verified**: no authorized
session or isolated test environment was supplied. No live mutations were performed.

All consumed endpoints use documented `jwtAuth` (Bearer JWT). The frontend also retains
`credentials: 'include'` for cookie compatibility; cookie session and CSRF semantics require team
agreement. `setTokenProvider()` accepts an optional in-memory provider. Public requests do not get
an implicit Authorization header. No authentication endpoints are implemented by this task.

| Method | Path                                      | Request                                                                                                                                 | Success                                                                            | Documented errors  | Consumer / verification                                                                              |
| ------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------- |
| GET    | `/api/boards/`                            | None                                                                                                                                    | 200 `Board[]`; owned boards only                                                   | 401                | Board chooser; mocked HTTP/schema/hooks/browser; unauthenticated live 401 verified                   |
| GET    | `/api/boards/{board_id}/`                 | Integer board ID                                                                                                                        | 200 `Board`; read updates recents                                                  | 401, 404           | Metadata; mocked; authenticated live pending                                                         |
| GET    | `/api/boards/{board_id}/lists/`           | Integer board ID; `search`, `priority`, `category`, `story_point`                                                                       | 200 `BoardKanbanResponse` with board summary, ordered lists and non-archived cards | 400, 401, 404      | Columns/cards/search/filters; mocked; unauthenticated live 401 verified on board 1 only              |
| GET    | `/api/boards/{board_id}/filters/`         | Integer board ID                                                                                                                        | 200 `BoardFilterOptionsResponse`                                                   | 401, 404           | Used priorities/categories/integer story points; mocked; authenticated live pending                  |
| GET    | `/api/boards/{board_id}/status/`          | Integer board ID                                                                                                                        | 200 `BoardStatusResponse`                                                          | 401, 404           | Server-computed sprint/board progress, capacity, timing; mocked; authenticated live pending          |
| POST   | `/api/boards/{board_id}/lists/`           | Strict `BoardListCreateRequest`: required name (1–255), optional description/list_type/position/color; UI sends name + custom list_type | 201 `BoardListWithCards`                                                           | 400, 401, 403, 404 | Add list, draft preservation, duplicate-submit guard, refetch canonical lists; mocked; no live write |
| PATCH  | `/api/boards/{board_id}/lists/{list_id}/` | Strict `PatchedBoardListUpdateRequest`: optional name (1–255), nonnegative integer position; at least one supplied                      | 200 `BoardListWithCards`                                                           | 400, 401, 403, 404 | Rename, drag and keyboard/menu list positioning; mocked; no live write                               |
| DELETE | `/api/boards/{board_id}/lists/{list_id}/` | Integer board/list IDs                                                                                                                  | 204 empty; cascades to contained cards                                             | 401, 403, 404      | Explicit cascading-delete confirmation; mocked; no live write                                        |

Workspace context also consumes **GET `/api/boards/workspaces/{workspace_id}/`** (protected JWT):
integer workspace ID from Board.workspace_id, 200 WorkspaceDetail (id, name, description, icon_id
1–20, is_archived, created_at, updated_at), documented 404. The sidebar uses the actual returned
name; unavailable details retain a clearly identified integer workspace ID. It is gated until board
metadata supplies the ID, cached by session/workspace, mocked-tested and not authenticated live-verified.

`apiRequest()` normalizes 400/401/403/404/409/429/5xx, network, timeout and malformed-success-JSON
errors. Error bodies stay `unknown`; they are never inserted as HTML or logged. Empty successful
responses return `undefined`; endpoints expecting JSON reject these through Zod. GET retries occur
at most once, only for network/5xx. Other errors, malformed data and writes are not auto-retried.
Protected 401 clears private queries, cancels in-flight requests, clears mutation cache, advances
session scope and disables protected fetching. An obsolete session's 401 cannot invalidate a newer
session. A 403 leaves the session and unrelated cached data intact.

## DTO and presentation semantics

- DTOs preserve exact snake_case names, integer IDs, required/null distinctions and ISO date-times.
  Zod rejects wrong types, fractional IDs, fractional/negative points, unknown priorities and
  date-only strings. Unknown response fields are tolerated/stripped for additive compatibility;
  unknown write fields are rejected. No data coercion or fabricated fallback is used.
- `BoardCard` computed fields including `is_completed`, checklist counts/progress and timing are
  documented as **strings**. The frontend validates strings exactly and displays checklist summary
  text; it does not coerce these to booleans/numbers or invent checklist items/comments. Backend
  clarification is needed before stronger completion or task-time behavior can consume them.
- Card `id` remains `backendId: number`; UI IDs are `String(id)` and display keys are derived using
  `formatTaskKey(id)`. List IDs use the same reversible form with integer `backendId`; workspace and
  board IDs remain server-derived integers (workspace name is loaded separately, with its ID as an explicit unavailable-name fallback).
  Drag IDs are namespaced by entity type to avoid list/card numeric ID collisions.
- Priority is exactly `critical`, `very_high`, `high`, `medium`, `low`, `very_low`. One shared config
  provides ordering, English/Persian labels and colors. Legacy `urgent` remains only for unrelated
  UI-kit examples; Sprint Board models/schemas/forms/fixtures cannot use it.
- A card has one `category: string`, never a category array. API filter choices come from the backend.
  Nullable story points remain null; zero is serialized explicitly and estimates accept integers only.
- `due_date`, `created_at`, `updated_at`, `completed_at` retain exact timestamp strings and offsets in
  adapters. Date display uses the timestamp's offset, preventing a near-midnight day shift. Editing
  a due time requires an explicit ISO date-time with Z/offset, or null to clear; unrelated changes
  do not rewrite dates. Calendar-only input has been replaced with a timestamp-compatible field.
- `list_type` provides semantics (`todo`, `in_progress`, `review`, `done`, `custom`), independent of
  name/position. Only `done` maps to completed-list presentation. Server positions determine order;
  list movement patches only the moved list and refetches canonical data, without client reindexing.
- Lists response includes active lists and non-archived cards. No client archive inference is applied.
  Search covers server-defined title/description matching, not arbitrary fixture-only people search.
  Filtered results never supply sprint totals; summary values always come from `/status/`.

## Blockers and discrepancies

- GET members documents member_id/display_name/avatar/bio/skills/role/role_display/joined_at in prose
  without an envelope or field schemas/nullability. No safe authenticated sample or backend-team
  agreement is available. Membership fetching, role-dependent capabilities, roster avatars and My Work
  are blocked. Task assignee names/IDs use documented nested UserSummary values; they are not passed
  off as board membership records or the current user. API roster is explicitly unavailable.
- Notifications, invitation links, recent items and several other operations lack response schemas.
  Existing API-mode notification control says the contract is incomplete, rather than claiming an
  empty inbox. No new unrelated screen was created to consume those endpoints.
- Board DELETE is `/api/boards/{board_id}/delete/`, not DELETE on the detail URL in the prompt.
  The branch has no board-delete interface, so neither path is called.
- No capability/current-user response is agreed. List writes are endpoint-backed attempts and the
  backend decides authorization; a 403 is shown without losing the draft or expiring the session.
  No privileged board-owner UI role was introduced. List position collision/reindex semantics and
  concurrent update conflicts still need authenticated verification/backend agreement.
- The stated prior workflow/helper/auth/proxy files were absent on this branch. The requested shared
  entry points were created, preserving existing Vite settings; no previous auth pages were changed.

See [all 59 operations](api-coverage.md), [backend gaps](api-gaps.md),
[integration workflow](api-integration-workflow.md) and [verification](testing.md).
