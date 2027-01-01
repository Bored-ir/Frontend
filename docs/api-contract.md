# API integration contract

## Notifications contract (2026-11-27)

The notification feature consumes authenticated `GET /api/boards/notifications/`,
`POST /api/boards/notifications/{notification_id}/read/`, and invitation accept/reject endpoints
under `/api/boards/invitations/{invitation_id}/`. It reuses `shared/api/http`, derives unread state
from `read_at === null`, performs category/date filtering locally, and polls every 60 seconds while
visible. Notification preferences and card reminder endpoints remain documented backend follow-ups
without UI integration in this phase.

Home and the signed-in sprint workspace share the notification popover and session-scoped cache.

## Shareable board invitations

Checked against Bored-ir/Backend develop at `89a174d6` in `boards/urls.py`,
`boards/views/invitation_views.py` and `boards/serializers/invitation_serializers.py`.
Both requests use the existing authenticated client with no body.

- `POST /api/boards/{board_id}/invite-link/` returns 201 with `{ url, expires_at }`.
  Owners and admins can create seven-day links. A 403 denies access and 404 means missing board.
  The UI checks the returned URL against the current origin and displays the API timestamp
  in the browser's local timezone. Set backend `FRONTEND_URL` to the public SPA origin.
  The backend default `http://localhost:3000` differs from Vite's default development origin.
  Mismatched URLs are withheld and reported to the user.
- `POST /api/boards/invite-links/{token}/accept/` returns 200 with `{ detail, board_id }`.
  A new member joins as an observer. Existing members can also receive success. A 404 covers
  invalid or used links, 410 indicates expiry, and 403 indicates denied access. Session refresh
  handles 401. Confirmation is explicit, including after registration and login.
- The SPA must serve `/invite/{token}` directly. Tokens from `token_urlsafe(32)` have 43
  base64url characters. Authentication links carry this path in a fragment. The document
  suppresses referrers. Deployment logging must redact both invitation paths. Use synthetic
  tokens for diagnostics. No preview, revocation or custom role/expiry API is assumed.
- The backend locks the pending invitation in a transaction but saves acceptance afterward,
  only for newly created memberships. Concurrent acceptance and existing-member semantics
  need backend review. The UI prevents duplicate submissions within a pending confirmation.

## Phone invitations and board members

This integration uses **KarBoard API (4).yaml**, SHA-256
`d5827220dd84cc9b070413be449f4e170573fa3f531e4f6a5b49e51f2d9cb7af`.

- `GET /api/boards/{board_id}/members/` supplies the owner and members for the header and task
  assignee picker through the same query. The header counts each `member_id` once.
- `POST /api/boards/{board_id}/invitations/` takes only `{ phone_number }`, with 11 digits
  beginning with `09`. A 201 returns `{ invitation_id, status: "pending" }` and the server
  notifies an existing account. A 400 means invalid phone, 403 means permission denied, 404 can
  mean a missing board or recipient account, and 409 covers membership or an earlier invitation.
- Invitation actions apply to `board_invitation` rows with an `invitation_id`. Accept and reject
  send bodyless POSTs with that ID, while the read POST uses the notification's `id`. Acceptance
  grants the server-defined observer role and refreshes board membership and board catalogs.
- Notifications have no documented invitation status or expiry field. When the API still returns
  an actionable-looking row, the session cache retains a resolved outcome after success, 404,
  or 410. A fresh session depends on what the API returns. The 404 and 410 responses distinguish
  unavailable and expired invitations after an action.

## Prior Sprint Board contract

The supplied **KarBoard API (3).yaml**, OpenAPI 3.0.3 / API 1.0.0, is authoritative for
this Sprint Board update (2026-11-21). SHA-256:
`5f02003f6534083c5fba0f3521786593c5eab4d61a37d976ade2fef216f44863`.
Earlier live observations below concern older contracts; this update uses synthetic tests only.
No authorized live environment was supplied and no live requests or writes were made.

## Sprint Board transport and identity

Login, catalog, profile and board use the same in-memory access JWT and shared `apiRequest`.
Protected requests explicitly opt into bearer auth and configured-origin `/api/` paths. Public
requests omit the bearer. The browser manages the HttpOnly refresh cookie.
A protected 401 coordinates one refresh and retry; rejected refresh/second 401 expires the
session. A 403 is an action-specific denial and preserves the session. Errors distinguish
validation, missing resources, conflicts, rate limiting, network/server failure and malformed data.
GET retries are bounded. Mutations may retry once after a protected 401 and successful refresh.

Query keys include session revision, board ID, resource, and server filters. Account changes
and logout cancel/remove private queries and mutations. Board composition is keyed by account
and board to reset private drafts, dialogs and selection. Late old-account responses cannot
populate new caches. Profile uses the existing `useProfile` query and `ProfileDialog`.
Home navigates to `/home` through the client router. Logout revokes the refresh cookie, clears
local session state even on failure, and retains board `returnTo`.
A late logout cannot clear a newer account. Locale is retained in the board URL and preference.

## Consumed board endpoints

All IDs are integer entity IDs. Response schemas validate types/nullability without coercion;
additive response fields are ignored and unsupported write fields rejected.

| Method | Path                                      | Request / response used                                                                                                     |
| ------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/boards/`                            | Owned `Board[]` chooser; shared boards use a direct link                                                                    |
| GET    | `/api/boards/{board_id}/`                 | `Board`: owner, workspace_id, icon_id, `cover_image_id`, `background_image_url`, sprint metadata, archive state, timestamps |
| GET    | `/api/boards/{board_id}/background/`      | Authenticated binary stream of the uploaded custom background (JPEG/PNG/GIF/WEBP)                                           |
| PUT    | `/api/boards/{board_id}/background/`      | Multipart `image` upload (≤10 MB). Owner/admin only; does not change `cover_image_id`. Returns `Board`                      |
| DELETE | `/api/boards/{board_id}/background/`      | Removes the uploaded background. Owner/admin only; `cover_image_id` unchanged                                               |
| PATCH  | `/api/boards/{board_id}/visibility/`      | `{ is_public }`. Owner-only in the UI. Returns `Board`                                                                      |
| GET    | `/api/boards/{board_id}/lists/`           | `search`, `priority=high/medium/low`, `label`, `story_point` (including zero); `BoardKanbanResponse`                        |
| GET    | `/api/boards/{board_id}/cards/`           | Accessible cards including archived; `assigned_to_me` for My Work; Archive Items filters `is_archived`                      |
| GET    | `/api/boards/{board_id}/filters/`         | Labels, priorities, integer story points                                                                                    |
| GET    | `/api/boards/{board_id}/status/`          | Optional `sprint_number`. Server progress, capacity and sprint timing                                                       |
| GET    | `/api/boards/{board_id}/members/`         | Complete `BoardMemberListItem[]`, independent of cards and filters; no pagination in YAML                                   |
| POST   | `/api/boards/{board_id}/lists/`           | Strict name plus optional description/position/color; UI sends name; canonical list                                         |
| PATCH  | `/api/boards/{board_id}/lists/{list_id}/` | Changed name or zero-based position; canonical list                                                                         |
| DELETE | `/api/boards/{board_id}/lists/{list_id}/` | Confirm cascade; empty 204                                                                                                  |
| GET    | `/api/boards/workspaces/{workspace_id}/`  | Actual workspace name; ID from board metadata                                                                               |

`KarBoard API (7).yaml` restricts list creation (`201`) and deletion (`204`) to the board owner or
a roster member with role `admin`. The frontend checks the authenticated account against `Board.owner`
and the board roster. The owner can manage an empty board and retains access when the roster
is unavailable. An `observer` or a viewer without board membership cannot manage lists. The server
authorizes every write. A rejected create preserves the draft. A rejected delete leaves the list
visible. A `403` on either action refreshes the roster.

List names/colors/order carry no completion semantics. List creates and renames update matching
cache fields while retaining each filtered card subset, then refetch the board. Pointer, keyboard
and menu moves PATCH the moved list with `{"position": destinationIndex}`, using the zero-based
index among the ordered active lists. The response contains one `BoardListWithCards`. The frontend
refetches the board before displaying the updated order because neighboring positions can change.
A rejected move leaves the saved order visible. If the refetch fails, the board keeps the last
known order and offers a read retry.

`KarBoard API (7).yaml` documents an integer `position >= 0` with no maximum. The current
backend requires `position < active list count` and requires at least one editable field in an
update. It also skips reordering if the requested index equals the moved list's stored position.
To reproduce, start with three active lists at positions 0, 1 and 2 and delete the first. The
remaining lists are `A(position=1), B(position=2)`. Moving A from visible index 0 to 1 sends
`PATCH` for A with `{"position":1}`. The server returns 200 with A still at position 1, and the
subsequent lists GET still returns A, B.
[Backend implementation](https://github.com/Bored-ir/Backend/blob/86cb447a4ab9ec30702b44a3f170ff0b86faba0d/boards/services/board_list_service.py#L790-L869)

My Work intersects the card IDs returned by the protected cards endpoint with the Kanban cards for
the selected sprint and active filters. The assignment read is scoped to the session and board,
runs when My Work is selected, and is invalidated with other board data after writes.

The board's AI toggle adds `use_embedding=true` to the lists request for a non-empty card search.
When semantic search returns `503`, the board keeps the last available results and offers a retry.
Turning AI off reruns the current text query using regular search.

## Card, checklist and comment endpoints

| Method         | Path                                                | Request / response used                                                                                                                                                                  |
| -------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET            | `/api/boards/{board_id}/cards/`                     | Accessible cards including archived. Optional `assigned_to_me`, `list_id`. Kanban lists omit archived cards; Archive Items filters `is_archived`                                         |
| POST           | `/api/boards/{board_id}/cards/`                     | `CardRequest`: required title/list, optional description, priority, assignee_ids, label_ids, sprint_number, story_point, position, due_date, is_completed, is_archived; canonical `Card` |
| GET            | `/api/boards/cards/{card_id}/`                      | `Card` with board/list identity, assignees, labels, completion/timestamps and embedded `checklists` array                                                                                |
| PATCH          | `/api/boards/cards/{card_id}/`                      | Strict nonempty partial `PatchedCardRequest`; `{ is_archived }` archives or restores a card. Canonical `Card`                                                                            |
| DELETE         | `/api/boards/cards/{card_id}/`                      | Confirm per-card deletion; empty success                                                                                                                                                 |
| GET            | `/api/boards/{board_id}/card-labels/`               | Existing labels for create/edit assignment; label CRUD outside this task                                                                                                                 |
| GET            | `/api/boards/cards/{card_id}/checklists/`           | `CardChecklist[]` (empty array when none)                                                                                                                                                |
| POST           | `/api/boards/cards/{card_id}/checklists/`           | Title only; creates another checklist (`201` `CardChecklist`)                                                                                                                            |
| PATCH / DELETE | `/api/boards/checklists/{checklist_id}/`            | Rename title / confirm delete                                                                                                                                                            |
| GET / POST     | `/api/boards/checklists/{checklist_id}/items/`      | Item array / content (+ optional story_point); canonical item                                                                                                                            |
| PATCH / DELETE | `/api/boards/checklist-items/{item_id}/`            | Content or is_completed / confirm delete                                                                                                                                                 |
| GET / POST     | `/api/boards/cards/{card_id}/comments/`             | Comment array / content; canonical comment                                                                                                                                               |
| PATCH / DELETE | `/api/boards/comments/{comment_id}/`                | Content / deletion; DELETE body is not consumed because YAML copies PATCH response text                                                                                                  |
| GET / POST     | `/api/boards/cards/{card_id}/attachments/`          | Attachment metadata array; multipart upload with the repeated `files` field                                                                                                              |
| GET            | `/api/boards/attachments/{attachment_id}/download/` | Authenticated binary download                                                                                                                                                            |
| DELETE         | `/api/boards/attachments/{attachment_id}/`          | Remove an attachment                                                                                                                                                                     |

Card creation, detail and update responses from the current API include `checklists`, an empty array
when the card has none. The card editor can render and manage every group. It uses the response from
`GET …/checklists/` when available and can show embedded checklists while that request is loading.
The frontend also accepts the legacy singular `checklist` fixture. Creation uses `POST …/checklists/`. [Published API schema](https://api.karboard.fpna.ir/api/schema/)

Card detail/update responses must match the requested board and card identities. Checklist/comment
updates also check returned resource IDs. Points on card writes are positive integers or null;
Kanban summaries/filter values permit zero. Due dates are ISO instants with explicit offset or
null, never date-only strings. The task UI uses the shared calendar plus an explicit time field rather than raw ISO entry.
Full timestamp strings/offsets survive adaptation and unrelated edits;
compact card/detail date display uses the source offset. Comments display in Asia/Tehran.

### Completion and reopening

`is_completed` is writable independently of `board_list_id`. Complete/reopen sends only
`{ is_completed: true/false }`. Moving or renaming a list never changes completion, and
`done_label.id` is a label identity, never a list destination. UI state follows the returned
boolean, not `completed_at`; timestamps remain server-owned. The YAML makes detail is_completed
optional, so an omitted field retains the existing Kanban boolean rather than inferring from time.
The detail schema accepts/preserves an explicitly returned boolean. Omitted optional metadata retains
known values; explicit null due dates/estimates clear them. Creates accept is_completed
in the adapter; the existing creation UI starts a new unfinished task.

### Membership and assignments

Roster items contain member_id, display_name, nullable avatar URL, bio, skills, role,
role_display and joined_at. KarBoard uses `member_id` as the account user ID accepted by card
assignment writes, as recorded in `boardMemberSchema`. The create, edit and card details pickers
use the board roster, including on filtered and empty boards, and expose loading, denial and retry.

Existing assignments remain visible when a member is absent from the roster. Unrelated edits omit
`assignee_ids`, and applying an empty selection sends `assignee_ids: []`. Duplicate creation omits
assignments, comments, checklists and completion history.

### Action-specific permissions

`board-capabilities` centralizes task/list writes, task completion, checklist management/toggling,
commenting and comment moderation. Management is established by actual board owner identity or
server dashboard `manageable` access; assignment grants no edit rights. The existing archived-board management gate is retained; participation follows the documented
comment/item permissions and backend denials. Backend denials remain authoritative and preserve useful input.

The maintainer explicitly approved ordinary-member checklist toggling on 2026-11-21, resolving
that conflict with the frontend policy for this task. Members may PATCH only is_completed on
items and post comments; checklist content/estimate changes and task/list writes remain management
operations. Comment authors edit/delete their own comments; managers can moderate. Controls,
forms, card/list menus and pointer/keyboard drag use the same capabilities and pending state.

Description/comment Markdown remains escaped plain text. Checklist estimate editing, label CRUD,
archive/sprint reassignment, reminders, notifications, invitations, settings, burndown and
retrospective integration are follow-ups, not missing endpoints implied by disabled controls.
See [gaps](api-gaps.md), [coverage](api-coverage.md) and [testing](testing.md).

# Part 2 — Authentication API Integration

## 4. Authentication API Overview

The frontend separately implements the KarBoard authentication endpoints.

Authoritative interactive documentation: https://api.karboard.fpna.ir/api/docs/  
OpenAPI schema: https://api.karboard.fpna.ir/api/schema/

### 4.1 CAPTCHA

The backend chooses the active provider. The frontend reads `provider` from each
`GET /api/accounts/captcha/` response and never hardcodes Turnstile versus the local image.

| Item                    | Contract                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operation               | `accounts_captcha_retrieve`                                                                                                                                               |
| Method / path           | `GET /api/accounts/captcha/`                                                                                                                                              |
| Success `200` Turnstile | `{ "provider": "turnstile", "site_key": string }`                                                                                                                         |
| Success `200` local     | `{ "provider": "local", "captcha_key": string, "captcha_image": string }`                                                                                                 |
| Image URL               | Absolute `…/captcha/image/<key>/` (proxied locally as `/captcha/…`)                                                                                                       |
| Turnstile script        | Loaded at runtime from `https://challenges.cloudflare.com/turnstile/v0/api.js`. The site key comes from the captcha response. Hostnames must be registered in Cloudflare. |
| Fallback                | `POST` captcha endpoints may return `503` `{ "message": string, "fallback_provider": "local" }`. The client refetches the challenge and shows the local image.            |

Turnstile tokens are single-use. After a failed send the widget is reset. After a local failure the
client refetches a new image. A 503 fallback does not auto-resubmit, because the local challenge
needs a typed code.

### 4.2 Login

The login, refresh and logout contract follows the supplied KarBoard API (6).yaml and the
[backend handlers at 1f2e513](https://github.com/Bored-ir/Backend/commit/1f2e513c98ccb2bfcf527465d781edfafe601ee4).

| Item                            | Contract                                                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Operation                       | `accounts_login_create`                                                                                              |
| Method / path                   | `POST /api/accounts/login/`                                                                                          |
| Docs                            | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create>                                                 |
| Request (`LoginRequest`)        | `{ "phone": string, "password": string }`                                                                            |
| Success `200` (`LoginResponse`) | `{ "message": string, "access": string }` with a nonempty access token. The server sets the HttpOnly refresh cookie. |
| Observed error `400`            | `{ "non_field_errors": ["Invalid phone number or password."] }`                                                      |

The client sends JSON with `credentials: 'include'` and validates the response at runtime.

### 4.3 Send OTP

| Item                              | Contract                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------- |
| Operation                         | `accounts_send_otp_create`                                                    |
| Method / path                     | `POST /api/accounts/send-otp/`                                                |
| Request Turnstile                 | `{ "phone": string, "captcha_token": string }`                                |
| Request local                     | `{ "phone": string, "captcha_key": string, "captcha_value": string }`         |
| Success `201` (`SendOTP`)         | `{ "phone": string }`                                                         |
| Error `400` missing captcha       | `{ "captcha": ["A CAPTCHA challenge is required."] }`                         |
| Error `400` wrong/expired captcha | `{ "captcha_value": ["The security code is incorrect, or it has expired."] }` |
| Error `503` Turnstile unavailable | `{ "message": string, "fallback_provider": "local" }`                         |

### 4.4 Register

| Item                             | Contract                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Operation                        | `accounts_register_create`                                                                                                       |
| Method / path                    | `POST /api/accounts/register/`                                                                                                   |
| Docs                             | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create>                                                          |
| Request (`RegisterRequest`)      | `{ "phone": string, "otp": string, "password": string, "confirm_password": string }`                                             |
| Password policy (observed `400`) | `{ "password": ["Password must contain at least 8 characters including uppercase, lowercase, number, and special character."] }` |
| Success `201` (`Register`)       | `{ "id": number, "phone_number": string, "created_at": string }`                                                                 |

### 4.5 Forgot Password

| Item                      | Contract                                                                      |
| ------------------------- | ----------------------------------------------------------------------------- |
| Operation                 | `accounts_password_forgot_create`                                             |
| Method / path             | `POST /api/accounts/password/forgot/`                                         |
| Request Turnstile         | `{ "phone": string, "captcha_token": string }`                                |
| Request local             | `{ "phone": string, "captcha_key": string, "captcha_value": string }`         |
| Success `201`             | `{ "phone": string }`                                                         |
| Error `400` missing phone | `{ "phone": ["User with this phone does not exist."] }` after a valid captcha |
| Captcha errors            | Same `400` / `503` captcha responses as send-otp                              |

### 4.6 Password Verify OTP

| Item          | Contract                                  |
| ------------- | ----------------------------------------- |
| Operation     | `accounts_password_verify_otp_create`     |
| Method / path | `POST /api/accounts/password/verify-otp/` |
| Request       | `{ "phone": string, "otp": string }`      |
| Success `201` | `{ "phone": string, "otp": string }`      |

### 4.7 Password Reset

| Item          | Contract                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Operation     | `accounts_password_reset_create`                                                                                    |
| Method / path | `POST /api/accounts/password/reset/`                                                                                |
| Request       | `{ "phone": string, "password": string, "password_confirm": string }` (`password` / `password_confirm` minLength 8) |
| Success `201` | `{ "phone": string }`                                                                                               |

Frontend adapter: `src/features/auth/api/auth-api.ts`.
Transport helper: `src/shared/api/http.ts`.
Local development: empty `VITE_API_BASE_URL` + Vite proxy `/api` and `/captcha` → `https://api.karboard.fpna.ir`.

The access JWT lives in memory in `shared/api/session.ts`. The browser manages the refresh JWT as an
HttpOnly cookie scoped to `/api/accounts/`. The backend sets `SameSite=Lax` and enables `Secure`
outside debug mode. Login, refresh, and logout include credentials. Refresh and logout use bodyless
POSTs without an access bearer. Keep the existing same-origin `/api` proxy for cookie delivery.
Direct API origins depend on backend CORS and browser cookie policy.

On startup, protected routes wait for one cookie refresh. Success keeps the current route and query
parameters. On failure, protected routes redirect to login with `returnTo`, validated on use with
`/home` as the fallback. Signup, reset and login stay accessible. Protected calls use the access
bearer and only accept configured-origin root-relative `/api/` paths.

---

## 5. Authentication Implementation Details

### Frontend files

- Authentication adapter: `src/features/auth/api/auth-api.ts`
- Transport helper: `src/shared/api/http.ts`

### Local development configuration

Local development uses:

- Empty `VITE_API_BASE_URL`.
- Vite proxy for `/api` and `/captcha`.
- Proxy destination: `https://api.karboard.fpna.ir`.

### Token handling

The shared session keeps the access token in memory. The browser sends the HttpOnly refresh cookie
with credentialed requests and applies rotations from the backend's `Set-Cookie` response header.

### Mock authentication

A provisional mock adapter remains at:

`src/features/auth/api/mock-auth-api.ts`

- Full sprint/board/burndown/retrospective integration is outside this directory feature.
- Production base URL / CORS assumptions when not using the local Vite proxy.
- Turnstile hostnames (`localhost` and the production frontend host) must be registered on the Cloudflare widget. Local Vite development redirects `127.0.0.1` to `localhost` because Turnstile treats the loopback IP as an unauthorized domain. Production CSP, if added later, must allow `https://challenges.cloudflare.com`.

## Workspace and board directories (2026-11-14)

All requests below use JWT bearer auth; GET requests consume Query's cancellation signal. Network
values are parsed as unknown, validated with Zod, and mapped once. Extra read fields are stripped;
consumed required fields are never replaced with sample data. Optional sidebar fields stay unknown;
nullable actor names and board categories retain null. Contract mismatches show an error.

| Purpose               | Method / path                              | Query / body                                                                       | Response consumed                                                                                                                                                       |
| --------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace directory   | `GET /api/boards/workspaces/`              | `search`, `sort=recent\|most_board`                                                | `WorkspaceList[]`: numeric id, name, description, icon_id, created_at, board_count                                                                                      |
| Create workspace      | `POST /api/boards/workspaces/`             | `{ name, description?, icon_id? }`                                                 | `WorkspaceDetail`: id, name, description, icon_id, is_archived, created_at, updated_at                                                                                  |
| Workspace details     | `GET /api/boards/workspaces/{id}/`         | none                                                                               | `WorkspaceDetail`; no boards, statistics or activity are assumed                                                                                                        |
| Workspace boards      | `GET /api/boards/workspaces/{id}/sidebar/` | none                                                                               | `BoardWorkspaceSidebar[]`; map **workspace** to workspaceId; preserve optional fields, including archive state                                                          |
| All accessible boards | `GET /api/boards/dashboard/`               | `search`, `access=all\|manageable`                                                 | total_board_count; workspace groups with workspace_name, board_count, boards                                                                                            |
| Home recents          | `GET /api/boards/recent/`                  | none                                                                               | recent_workspaces and recent_boards; display **visited_at**, never updated_at/created_at as visit time                                                                  |
| Current profile       | `GET /api/accounts/profile/`               | none                                                                               | display_name, user_display_name, user_phone_number, member_since, avatar/resume nullable URLs, bio, skills, `theme=theme_1\|theme_2\|theme_3`, `theme_mode=light\|dark` |
| Profile theme         | `PATCH /api/accounts/profile/template/`    | `{ theme?, theme_mode? }`                                                          | Current `theme` and `theme_mode`                                                                                                                                        |
| Create board          | `POST /api/boards/create/`                 | `{ workspace_id, name, description?, sprint_duration_days?, category?, icon_id? }` | Full `Board`; map **workspace_id** to workspaceId                                                                                                                       |
| Open board            | `GET /api/boards/{id}/`                    | none                                                                               | Full Board with workspace_id, owner, current_sprint_number, sprint_started_at, sprint_duration_days, category, icon_id, timestamps, is_archived                         |
| Board progress        | `GET /api/boards/{id}/status/`             | none (default selected sprint)                                                     | board_id, board_name, nullable board_category, sprint_number; board_progress and sprint_progress with total_cards, completed_cards, percentage                          |
| Board activity        | `GET /api/boards/{id}/activities/`         | `limit` (1–100), `offset` (starts at 0)                                            | count/limit/offset/results with actor, target, change and timestamp fields as described below                                                                           |
| Refresh               | `POST /api/accounts/refresh/`              | none                                                                               | `{ access }` plus the rotated cookie when enabled. A missing, invalid or expired cookie returns 401.                                                                    |
| Logout                | `POST /api/accounts/logout/`               | none                                                                               | `{ message }`. The server revokes and clears the cookie. Local session and private cache clear even when server logout is unconfirmed.                                  |

### Current profile media editing (2026-12-08)

- `PATCH /api/accounts/profile/update/`: changed `display_name`, `bio`, and/or `skills` only.
- `PATCH /api/accounts/profile/template/`: update `theme` (`theme_1`, `theme_2`, or `theme_3`),
  `theme_mode` (`light` or `dark`), or both. The authenticated header loads the current values
  from the profile response and persists changes through this endpoint.

  The Trello UI-kit variant is frontend-only. The endpoint still accepts only `theme_1`,
  `theme_2` and `theme_3`, so choosing Trello stores a per-account browser preference
  (`tak-ray-trello-preference:<accountId>` in `localStorage`) and sends no `theme` change;
  `theme_mode` continues to sync through this endpoint. Moving the Trello choice into the
  account requires a new contract value first. This gap is unverified against the backend
  because no such value exists in the published schema.

- `PUT /api/accounts/profile/avatar/`: multipart `image` upload.
- `PUT /api/accounts/profile/resume/`: multipart `resume` upload.
- `GET /api/accounts/profile/avatar/file/`: authenticated binary avatar; API client must provide
  bearer auth.
- `GET /api/accounts/profile/resume/file/`: authenticated binary resume; API client must provide
  bearer auth.

- `DELETE /api/accounts/profile/avatar/` and `DELETE /api/accounts/profile/resume/`: authenticated,
  no request body, and an empty `204` on success. The current OpenAPI schema documents these
  operations.

The schema describes the file responses as binary, although it lists `application/json` under the
`200` responses. The frontend expects binary media and treats JSON as an invalid file response.
Profile and account controls use the same session-scoped file cache. Saves refresh the profile
metadata and re-fetch a replaced file when its URL stays the same. The schema was checked via its
[public endpoint](https://api.karboard.fpna.ir/api/schema/). Authenticated reads and edits were tested
with browser fixtures.

Dashboard board items expose id/name/description/icon_id/updated_at/current_sprint_number,
access_label (`manageable` or `view_only`), total_people_count and other_people_count. The UI displays
actual counts and server labels. The label does not establish workspace ownership or authorize an
unrelated action. No member/avatar requests are needed. `GET /api/boards/` is intentionally unused
because it returns owned boards only.

Dashboard groups have no workspace ID. Group headings are plain text, even for duplicate names.
Workspace links/selectors use only IDs from ID-bearing workspace/detail/sidebar/recent responses.
Board detail is fetched only when opening a board, since successful reads change recent history.
`/boards/:id` opens the API-backed Sprint Board with that path ID, using the existing board detail,
lists, filters, status and workspace adapters. `/sprint-board?board=<id>` remains a compatible entry
point. The board path takes precedence over legacy query IDs and cannot enable demo fixtures.

The Sprint Workspace uses `?sprint=N` for the board, retrospective and burndown routes. The Kanban
filters the lists response by each card's `sprint_number`. All three pages use the board status
endpoint for the selected sprint and prefer its calculated current sprint. Board metadata supplies
the default if status is unavailable. The backend calculates the selected start from the fixed
Sprint 1 `sprint_started_at` plus `(N - 1) * sprint_duration_days`. The frontend converts the
selected start timestamp to a UTC calendar day and adds `duration - 1` calendar days for the
inclusive end. The exclusive next-sprint boundary previously displayed in Kanban was one day later.
The standalone development previews use local fixtures.
[Board status calculation](https://github.com/Bored-ir/Backend/blob/86cb447a4ab9ec30702b44a3f170ff0b86faba0d/boards/services/board_list_service.py#L294-L367)
[Burndown reporting period](https://github.com/Bored-ir/Backend/blob/86cb447a4ab9ec30702b44a3f170ff0b86faba0d/burndown/services/burndown_service.py#L24-L42)

The Activity Logs route loads all activity for its board in pages of 50. The workspace overview
keeps its five-record preview. The dashboard's `manageable` label controls visibility and access
in the Sprint Workspace. The activity endpoint still permits authorized board members to read
board activity. The endpoint has no sprint filter.

The [activity serializer](https://github.com/Bored-ir/Backend/blob/develop/boards/serializers/activity_serializers.py)
returns event `id`, `board_id`, `actor_id`, nullable `actor_display_name`, `action`,
`created_at`, and where available `field_name`, `description`, `target_type`, `target_id`,
`old_value` and `new_value`. Values include native scalars, nulls and lists as well as legacy
serialized strings. The client accepts missing actor identity. It resolves numeric assignees
against `GET /api/boards/{id}/members/` by account `member_id` and retains historical names.
The English board timeline displays the API `description` directly when available, with
structured formatting for missing messages, repeated action codes and recognized legacy
field or numeric assignee messages. Persian uses localized action and change descriptions.
Both calendar pickers produce date-only values for the same inclusive local date filter.

The [board activity view](https://github.com/Bored-ir/Backend/blob/develop/boards/views/activity_views.py)
accepts only `limit` and `offset`. It lacks actor, action and inclusive date bounds
(proposed parameters `actor_id`, `action`, `date_from`, `date_to`). The client sends none of
those parameters. Ordinary browsing requests only the batches needed for navigation. Activating a filter loads
the remaining pages, deduplicates by event ID, then applies actor name, action group and
inclusive browser-local calendar dates before displaying 10 entries per page.
The unfiltered timeline uses the API count and shows 10 entries per page. It caches batches of
50 by board and session. Jumping from page 1 to 13 requests offset 100 directly, skipping 50.
Changing a filter resets the visible page. Returning from a target restores the saved page. Failures
block filtered results until retry. This costs a full read on large boards. Offset pagination
has no snapshot token, so concurrent writes can change results during the scan.
Filters and scroll position use the session and board scoped in-memory query cache.

A card's display key is `KB-{card_number}` within its board. The stable `id` remains the
API and `/boards/{boardId}?sprint={sprint_number}&task={id}` identity. Local demo cards
use their fixture sequence. API search stays server-driven. Logs join card targets to
`GET /api/boards/{id}/cards/` for the current public number, title and sprint. The activity
DTO has no historical `card_number` or `sprint_number`. Older events without target IDs
cannot be linked safely. Deleted, archived or inaccessible cards stay unlinked. Board
links stay within the validated board. See the [event writer](https://github.com/Bored-ir/Backend/blob/develop/boards/services/activity_service.py).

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
Workspace sort “recent” means recently created, never recently visited.

Protected 401s coordinate one shared cookie refresh and at most one retry per original unauthorized
request. Rotation keeps the same cache scope. A second 401 or a 401 from refresh clears the session.
403 remains an action-specific permission denial.
Network refresh failures remain errors and do not report successful authentication. Concurrent
account changes reject old responses as cancellation and clear private queries/mutations.
TanStack Query disables mutation retries. Success invalidates account-scoped lists, counts, details,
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
falls back to session memory. No board contents, credentials or profile data are stored. The Starred
view intersects preferences with current accessible dashboard results, with separate empty and
no-search-match states. It never renders stored board metadata. See [known gaps](api-gaps.md).
It is intended for unit tests only.

---

## Current verification boundary

The task and Kanban browser suites use deterministic mocks. Live completion, assignment, and
concurrency verification remain pending. The report pages have separate owner-role evidence in
[Sprint Retrospective and Burndown](#sprint-retrospective-and-burndown).

## Sprint Retrospective and Burndown

These routes use `KarBoard API (7).yaml` (SHA-256
`6b3310839c985e2f2e7a92881bf8e9937f7ae1d1839cc4134ced02d882bd0fcd`),
`retrospectives-api.md`, and pages 2–9 of the Burndown API guide. Browser fixtures derived from
the guides cover the frontend contract. On 2026-12-02, the production frontend build exercised
owner workflows on the authorized test backend with a disposable workspace, board and sprint.
Other roles retain mocked browser coverage.

Board feature capabilities use the authenticated JWT account ID, `Board.owner`, and the roster
`member_id` and `role`. The owner is available in the manager picker even when absent from the
roster response. Burndown `members[].id` and `entries[].member_id` refer to the account ID accepted
by the member filter. The editor verifies the account in the sprint members array before allowing
a write. Activity Logs retain their existing dashboard policy.

### Retrospective

The header shows the selected sprint range and preserves a saved retrospective `sprint_date` when
it differs from the range start. The settings form displays the saved value. Creation sends the
selected sprint number and omits an unset date so the backend can calculate its default.

| Method | Path under `/api/retrospectives/`     | Contract                                                                                                                                                   |
| ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `boards/{board_id}/`                  | Board collection. Select by `sprint_number`.                                                                                                               |
| POST   | `boards/{board_id}/`                  | Selected sprint, optional title, summary, date, publication, editability and managers. Omitted date is server-derived. Returns a retrospective with `201`. |
| GET    | `{retrospective_id}/`                 | Board/sprint-scoped detail with nested lists, entries and viewer capabilities. A detail `404` replaces cached detail with an unavailable state.            |
| PATCH  | `{retrospective_id}/`                 | Changed settings, including date and sprint number. An empty manager array clears all assignments. Returns canonical detail.                               |
| DELETE | `{retrospective_id}/`                 | Cascading deletion, empty `204`.                                                                                                                           |
| POST   | `{retrospective_id}/lists/`           | Name, required initial comment, optional description/position. Returns the list with the initial entry.                                                    |
| PATCH  | `{retrospective_id}/lists/{list_id}/` | Rename with `{name}`. Returns the updated list.                                                                                                            |
| DELETE | `{retrospective_id}/lists/{list_id}/` | Cascading list deletion, empty `204`.                                                                                                                      |
| POST   | `lists/{list_id}/entries/`            | Required content, optional anonymity/position. Returns the entry with server status and author capabilities.                                               |
| POST   | `entries/{entry_id}/review/`          | Accept/reject or set accepted-entry visibility. Returns the updated entry.                                                                                 |
| DELETE | `entries/{entry_id}/`                 | Author deletion from `can_delete`, including anonymous authors, empty `204`.                                                                               |
| POST   | `lists/{list_id}/entries/reorder/`    | Unique `entry_ids` equal to the viewer's permitted set. Returns entries in canonical order.                                                                |
| POST   | `entries/{entry_id}/reaction/`        | Add/replace `like` or `dislike`. Returns `{entry_id, reaction}`; reload detail for counts and admin identities.                                            |
| DELETE | `entries/{entry_id}/reaction/`        | Remove viewer reaction, empty `204`.                                                                                                                       |

The frontend requires a nonblank first comment, shows validation beside the field, and omits blank
list descriptions. The client allows individual deletion only when `can_delete` is true, the entry
is not the initial comment, and another visible entry remains in the list. The server still
authorizes each request.

The focused guide allows admins to manage lists on locked or hidden retrospectives. Generated
rename prose requires editability. The live board-owner check returned `200` for list rename on a
published retrospective with `is_editable: false`. A subsequent detail read confirmed the renamed
list and the unchanged lock. Live verification of a non-owner admin and rename on a hidden
retrospective remains pending. Member and list-manager contributions respect
publication and editability, and stale `403` or `404` permissions trigger reads. Review uses
`POST` and accepts visibility changes for accepted entries. Reaction responses acknowledge the
selection and canonical detail supplies the new counts. Reorder requires a published, editable
retrospective. Admin payloads include every returned list entry, and manager payloads include
accepted visible entries. The detail response controls which entries the viewer can see.

The live owner smoke also confirmed creation and the accepted initial comment (`201`), publication
and lock changes (`200`), an accepted anonymous owner comment with `can_delete` (`201`), reorder
(`200`), hiding an accepted comment and reacting to it as the owner (`200`), and retrospective
deletion (`204`).

### Burndown

| Method | Path under `/api/burndown/`    | Contract                                                                                                                                                         |
| ------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `boards/{board_id}/`           | Positive `sprint_number`, optional `member_id`, `date_from` and `date_to`. Inclusive filters apply to `entries`. The remaining fields describe the whole sprint. |
| POST   | `boards/{board_id}/`           | Sprint query only. Body includes `report_date`, changed `estimated`, `done` and/or `description`. Returns a report, `201` on create and `200` on update.         |
| PATCH  | `boards/{board_id}/access/`    | Admin sends `sprint_number` and `access_state`. Response identifies the board and sprint.                                                                        |
| GET    | `boards/{board_id}/export.csv` | Same active filters as the log. Protected `text/csv; charset=utf-8` response, downloaded byte for byte with BOM and empty cells.                                 |

The Burndown guide supplies the upsert body and `201` behavior absent from the generated POST
operation. The editor uses the unfiltered sprint response independently of the filtered log.
A numeric `null` clears the estimate or done count, an empty string clears the description,
and omission preserves the saved field. Server date-only fields retain their calendar day,
including inclusive sprint bounds, and `day_number` can be zero. Access changes affect only the
selected sprint. Report authoring follows `can_edit`, which may remain true for admins when access
is `disabled` or `view_only`.

The date filter limits choices to the report's inclusive sprint period. The chart and header
use the shared board status dates when available. If status is unavailable, Burndown uses the
report's date-only bounds. If both responses are available and their bounds disagree, the chart
shows an error and the contribution log and CSV remain available.

The live owner smoke confirmed the sprint read (`200`), report creation (`201`), same-day update
(`200`), numeric and description clearing, and owner reads and writes after setting access to
`disabled`. The member-filtered CSV returned `text/csv` with a UTF-8 BOM, an empty estimate
cell and a reported zero. The browser download matched the raw response byte for byte. The protected
session restored on browser reload. Both disposable fixtures were removed and returned `404`
on readback.

The chart presents **Reported daily effort** as direct values for a selected member and sums of
available reports for all members. Zero is an observation. Missing dates and all-null values remain
gaps. Current card and story-point totals, percentages and active cards come from `summary` and
`cards`. **An authoritative historical remaining-story-point series or documented reconstruction
rules are still needed for a true burndown.** The `/dev/burndown` route retains the fixture
ideal/actual calculations.

Both pages use the protected transport and session-scoped private queries. Writes reconcile their
canonical response before refresh. A failed read after a successful write can be retried without
replaying the mutation. CSV handling shares authentication, abort, timeout, and JSON error handling.

## CSV to Card staging

The backend's supplied `csv-to-card-report.html` is authoritative for the staging import flow.
All requests use the shared protected transport. `GET /api/boards/{board_id}/my-role/` controls
whether the CSV navigation link is shown (`can_manage === true`); the page also handles direct
navigation and backend 403 responses. This UI check does not replace backend authorization.

| Method         | Path                                              | Frontend use                                                                       |
| -------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| GET            | `/api/boards/import/template/`                    | Download the backend-provided CSV Blob and use `Content-Disposition` when exposed. |
| POST           | `/api/boards/{board_id}/imported-cards/import/`   | Send the original file as multipart field `file`; the browser sets the boundary.   |
| GET            | `/api/boards/{board_id}/imported-cards/`          | Read the complete staging list in backend order.                                   |
| PATCH / DELETE | `/api/boards/imported-cards/{imported_card_id}/`  | Edit supported staging fields or delete a staging row.                             |
| GET            | `/api/boards/{board_id}/lists/`                   | Reuse the board list query for transfer destinations.                              |
| POST           | `/api/boards/{board_id}/imported-cards/transfer/` | Transfer selected IDs atomically into one board list.                              |

CSV parsing and validation remain backend responsibilities. The documented file constraints are
UTF-8, `.csv`, a required `Title` column, at most 50 MB and 1,000 data rows. Successful import
responses include counts, row errors (`line`, `field`, `message`) and imported staging records;
subsequent uploads append to staging, so the page refreshes the complete staging list after upload.
File-level HTTP 400 errors are displayed separately from row errors. Imported cards stay distinct
from real board cards until the transfer endpoint succeeds. A successful transfer clears selected
IDs, reloads staging, and invalidates the board query; failures retain the selection.

`ImportedCard` has its own frontend schema and patch type. Supported edits are title, description,
priority, story points, due date, existing `label_ids`, new `label_names`, checklist item strings,
and `assignee_ids`. Existing member, label, list, authentication and error-query infrastructure is
reused where available. No frontend CSV parser, fixture fallback, or client-side real-card creation
is used.

## Board Information and sprint selection

The authenticated Information route shares the board detail and status queries with Kanban.
The [board status service](https://github.com/Bored-ir/Backend/blob/17c11d560d31c78e7da4c3d5a20f1d6e12cf3887/boards/services/board_list_service.py)
calculates consecutive periods starting at sprint one. A successful status response for an
explicit positive number can describe a future period. Use
`calculated_current_sprint_number` as the upper bound with `current_sprint_number` from board
detail as a compatibility fallback. The selector lists up to six recent periods plus the
selection. Manual jumps reuse the private status query and verify both board and sprint IDs.
No sprint-history endpoint is needed. Activity and CSV remain board-wide.

Board detail exposes `cover_image_id` and `background_image_url`. The existing presentation model
supports a background color, but the server provides no board color field. Information shows
an unavailable value for color in this case. List and label colors belong to separate entities.

The Information overview reads the selected status directly. It does not request lists or
derive progress from filtered cards. Custom images and preset covers are available through
the existing board fields. The API does not expose a separate background color.

### Release prerequisite for PR #83

The private route allowlist in PR #83's deployment configuration must include `info` in
the board suffix group alongside `burndown|retrospective|logs|csv-to-card`. Without this
change, direct Information requests reach the HTTP 404 fallback. The deployment owner
should include `/boards/21/info` in the private URL cases in `scripts/check-indexing.ts`
and verify HTTP 200 for both trailing-slash forms, the private app shell, no-store caching,
`X-Robots-Tag: noindex` and exclusion from the public sitemap before rollout.
