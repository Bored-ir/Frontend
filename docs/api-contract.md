# API integration contract

For this feature, the user-supplied `KarBoard API (1).yaml` is authoritative. The older observed
auth contracts below remain unchanged except login, refresh and logout.

Interactive docs: <https://api.karboard.fpna.ir/api/docs/>
OpenAPI schema: <https://api.karboard.fpna.ir/api/schema/>

## Consumed: Auth captcha

| Item                     | Contract                                                            |
| ------------------------ | ------------------------------------------------------------------- |
| Operation                | `accounts_captcha_retrieve`                                         |
| Method / path            | `GET /api/accounts/captcha/`                                        |
| Success `200` (observed) | `{ "captcha_key": string, "captcha_image": string }`                |
| Image URL                | Absolute `…/captcha/image/<key>/` (proxied locally as `/captcha/…`) |

## Consumed: Auth login

| Item                            | Contract                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| Operation                       | `accounts_login_create`                                                                          |
| Method / path                   | `POST /api/accounts/login/`                                                                      |
| Docs                            | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create>                             |
| Request (`LoginRequest`)        | `{ "phone": string, "password": string }`                                                        |
| Success `200` (`LoginResponse`) | `{ "message": string, "access": string, "refresh": string }`; all required and runtime validated |
| Observed error `400`            | `{ "non_field_errors": ["Invalid phone number or password."] }`                                  |

## Consumed: Auth send OTP

| Item                                   | Contract                                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Operation                              | `accounts_send_otp_create`                                                                     |
| Method / path                          | `POST /api/accounts/send-otp/`                                                                 |
| Request (`SendOTPRequest`)             | `{ "phone": string, "captcha_key": string, "captcha_value": string }`                          |
| Success `201` (`SendOTP`)              | `{ "phone": string }`                                                                          |
| Observed error `400` (missing captcha) | `{ "captcha_key": ["This field is required."], "captcha_value": ["This field is required."] }` |

## Consumed: Auth register

| Item                        | Contract                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Operation                   | `accounts_register_create`                                                           |
| Method / path               | `POST /api/accounts/register/`                                                       |
| Docs                        | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create>              |
| Request (`RegisterRequest`) | `{ "phone": string, "otp": string, "password": string, "confirm_password": string }` |
| Success `201` (`Register`)  | `{ "id": number, "phone_number": string, "created_at": string }`                     |

## Consumed: Auth password forgot

| Item                 | Contract                                                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operation            | `accounts_password_forgot_create`                                                                                                                   |
| Method / path        | `POST /api/accounts/password/forgot/`                                                                                                               |
| Request              | `{ "phone": string }`                                                                                                                               |
| Success `201`        | `{ "phone": string }`                                                                                                                               |
| Observed error `400` | `{ "phone": ["User with this phone does not exist."] }`                                                                                             |
| Gap                  | OpenAPI/live body is phone-only. The reset UI still requires captcha (same widget as signup) before Send SMS; captcha is not sent to this endpoint. |

## Consumed: Auth password verify OTP

| Item          | Contract                                  |
| ------------- | ----------------------------------------- |
| Operation     | `accounts_password_verify_otp_create`     |
| Method / path | `POST /api/accounts/password/verify-otp/` |
| Request       | `{ "phone": string, "otp": string }`      |
| Success `201` | `{ "phone": string, "otp": string }`      |

## Consumed: Auth password reset

| Item          | Contract                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Operation     | `accounts_password_reset_create`                                                                                    |
| Method / path | `POST /api/accounts/password/reset/`                                                                                |
| Request       | `{ "phone": string, "password": string, "password_confirm": string }` (`password` / `password_confirm` minLength 8) |
| Success `201` | `{ "phone": string }`                                                                                               |

Frontend adapter: `src/features/auth/api/auth-api.ts`.
Transport helper: `src/shared/api/http.ts`.
Local development: empty `VITE_API_BASE_URL` + Vite proxy `/api` and `/captcha` → `https://api.karboard.fpna.ir`.

JWT access/refresh tokens live only in `shared/api/session.ts` memory. `Remember me` does not persist credentials.
Reloading requires login. Protected calls opt in to bearer auth and only accept configured-origin
root-relative `/api/` paths; signup/reset/captcha stay public. No tokens enter storage or query strings.
A validated internal `returnTo` route is honored after login, defaulting to `/home`.

A provisional mock adapter remains at `src/features/auth/api/mock-auth-api.ts` for unit tests only.

## Still needed for later features

- Full sprint/board/burndown/retrospective integration is outside this directory feature.
- Production base URL / CORS assumptions when not using the local Vite proxy.
- Optional: captcha fields on `password/forgot/` if the backend wants server-side bot checks for reset SMS.

## Workspace and board directories (2026-11-14)

All requests below use JWT bearer auth; GET requests consume Query's cancellation signal. Network
values are parsed as unknown, validated with Zod, and mapped once. Extra read fields are stripped;
consumed required fields are never replaced with sample data. Optional sidebar fields stay unknown;
nullable actor names and board categories retain null. Contract mismatches show an error.

| Purpose               | Method / path                              | Query / body                                                                       | Response consumed                                                                                                                                   |
| --------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace directory   | `GET /api/boards/workspaces/`              | `search`, `sort=recent\|most_board`                                                | `WorkspaceList[]`: numeric id, name, description, icon_id, created_at, board_count                                                                  |
| Create workspace      | `POST /api/boards/workspaces/`             | `{ name, description?, icon_id? }`                                                 | `WorkspaceDetail`: id, name, description, icon_id, is_archived, created_at, updated_at                                                              |
| Workspace details     | `GET /api/boards/workspaces/{id}/`         | none                                                                               | `WorkspaceDetail`; no boards, statistics or activity are assumed                                                                                    |
| Workspace boards      | `GET /api/boards/workspaces/{id}/sidebar/` | none                                                                               | `BoardWorkspaceSidebar[]`; map **workspace** to workspaceId; preserve optional fields, including archive state                                      |
| All accessible boards | `GET /api/boards/dashboard/`               | `search`, `access=all\|manageable`                                                 | total_board_count; workspace groups with workspace_name, board_count, boards                                                                        |
| Home recents          | `GET /api/boards/recent/`                  | none                                                                               | recent_workspaces and recent_boards; display **visited_at**, never updated_at/created_at as visit time                                              |
| Current profile       | `GET /api/accounts/profile/`               | none                                                                               | display_name, user_display_name, user_phone_number, member_since, avatar/resume nullable URLs, bio, skills                                          |
| Create board          | `POST /api/boards/create/`                 | `{ workspace_id, name, description?, sprint_duration_days?, category?, icon_id? }` | Full `Board`; map **workspace_id** to workspaceId                                                                                                   |
| Open board            | `GET /api/boards/{id}/`                    | none                                                                               | Full Board with workspace_id, owner, current_sprint_number, sprint_started_at, sprint_duration_days, category, icon_id, timestamps, is_archived     |
| Board progress        | `GET /api/boards/{id}/status/`             | none (default selected sprint)                                                     | board_id, board_name, nullable board_category, sprint_number; board_progress and sprint_progress with total_cards, completed_cards, percentage      |
| Board activity        | `GET /api/boards/{id}/activities/`         | `limit=5`, `offset=0`                                                              | count/limit/offset/results; event id, board_id, actor_id, nullable actor_display_name, action, optional field/value/description strings, created_at |
| Refresh               | `POST /api/accounts/refresh/`              | `{ refresh }`                                                                      | required access; optional rotated refresh                                                                                                           |
| Logout                | `POST /api/accounts/logout/`               | `{ refresh }`                                                                      | success body unused; session and private cache clear even if revocation cannot be confirmed                                                         |

Dashboard board items expose id/name/description/icon_id/updated_at/current_sprint_number,
access_label (`manageable` or `view_only`), total_people_count and other_people_count. The UI displays
actual counts and server labels. The label does not establish workspace ownership or authorize an
unrelated action. No member/avatar requests are needed. `GET /api/boards/` is intentionally unused
because it returns owned boards only.

Dashboard groups have no workspace ID. Group headings are plain text, even for duplicate names.
Workspace links/selectors use only IDs from ID-bearing workspace/detail/sidebar/recent responses.
Board detail is fetched only when opening a board, since successful reads change recent history.
The board landing page has live details and workspace navigation; a full Kanban implementation is
outside this task and is not present on this branch.

Creation rules: workspace names trim to 1–150 characters; board names to 1–255. Category is free text
up to 100 characters, not a fabricated enum. Sprint duration is integer 1–365, default 14; localized
digits are normalized at the form boundary. Both icon fields are integer 1–20, default 1. Request
schemas strip unsupported fields: owner, sprint number, archive state, timestamps, favorites,
background colors and workspace moves are never sent. Board creation is restricted to workspace
owners on the server; WorkspaceList has no ownership field. All accessible workspaces remain
selectable with an explicit ownership explanation; a denial preserves the complete form.

Workspace summaries aggregate **board_progress** across all accessible sidebar boards, including
explicitly marked archived boards. Completion is sum(completed_cards) / sum(total_cards), not a mean
of percentages; zero cards means no percentage. Any failed or still-pending status withholds totals;
it does not contribute zero. Each successful card still shows its own progress. Status/activity
requests run only on the overview, use per-workspace/board account keys, cache for 30 seconds, and
share a four-request concurrency limit. Responses with another board/workspace ID are rejected.
Activity merges by timestamp, then board/event ID; keys include both IDs. At most five events from
each board are sampled and fifteen displayed. This is recent activity, not a complete audit log.

API date-times must include a timezone offset. Absolute times render with Intl in the browser's
local timezone, en-US or fa-IR locale/calendar; home recents use elapsed relative time from visited_at.
Workspace sort “recent” means recently created, never recently visited. No date-only fields or
burndown calculations are introduced.

401 coordinates one shared refresh and at most one retry per original unauthorized request;
refresh never recursively refreshes. Rotated tokens keep the same cache scope. A second 401 or
invalid/expired refresh clears the session. 403 remains an action-specific permission denial.
Network refresh failures remain errors and do not report successful authentication. Concurrent
account changes reject old responses as cancellation and clear private queries/mutations. Normal
mutations have no automatic retry. Success invalidates account-scoped lists, counts, details,
overview data and home queries. GET board success specifically invalidates recents.

Errors distinguish validation, 401 expiry, 403 denial, 404 missing resources and network/server
failures. Server field errors and generic form errors remain visible with input preserved. No
edit/archive/delete endpoint is called; no dead management menu is offered.

## Favorites contract gap

The YAML contains no star/unstar endpoint or writable favorite field. Sidebar favorite_by is not a
mutation contract or a complete global favorites source. `features/favorites` is a replaceable local
preference adapter. Storage contains only positive numeric board IDs under an account-scoped key.
A numeric user_id/sub from the successfully issued JWT provides the account namespace; it is used
for preference partitioning, never permission enforcement. Missing identity or inaccessible storage
falls back to session memory. UI labels say “Saved on this device · Not synced” or “Saved for this
session only · Not synced”. No board contents, credentials or profile data are stored. The Starred
view intersects preferences with current accessible dashboard results, with separate empty and
no-search-match states. It never renders stored board metadata. See [known gaps](api-gaps.md).
