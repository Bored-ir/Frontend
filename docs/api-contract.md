# API Integration Status

## Overview

This document describes the frontend's consumed KarBoard API contracts, including the Sprint Board and authentication integrations.

**Authoritative interactive documentation:** https://api.karboard.fpna.ir/api/docs/  
**OpenAPI schema:** https://api.karboard.fpna.ir/api/schema/

---

# Part 1 — Sprint Board API Integration

## 1. Consumed KarBoard API Contract

Baseline: supplied **KarBoard API.yaml**, OpenAPI 3.0.3, API 1.0.0, 59 operations.

The [live schema](https://api.karboard.fpna.ir/api/schema/) was fetched on 2026-11-12 and its parsed content matched the supplied file exactly. [Swagger](https://api.karboard.fpna.ir/api/docs/) remains an inspection aid.

Authenticated responses and mutations are **not live-verified**: no authorized session or isolated test environment was supplied. No live mutations were performed.

### Authentication and transport

For the Sprint Board API integration, all consumed endpoints use documented `jwtAuth` (Bearer JWT).

The frontend also retains `credentials: 'include'` for cookie compatibility; cookie session and CSRF semantics require team agreement.

`setTokenProvider()` accepts an optional in-memory provider. Public requests do not get an implicit Authorization header.

Authentication endpoints are implemented separately in Part 2 of this document; they were not implemented as part of the original Sprint Board API integration task.

### Consumed Sprint Board endpoints

| Method | Path | Request | Success | Documented errors | Consumer / verification |
|---|---|---|---|---|---|
| GET | `/api/boards/` | None | 200 `Board[]`; owned boards only | 401 | Board chooser; mocked HTTP/schema/hooks/browser; unauthenticated live 401 verified |
| GET | `/api/boards/{board_id}/` | Integer board ID | 200 `Board`; read updates recents | 401, 404 | Metadata; mocked; authenticated live pending |
| GET | `/api/boards/{board_id}/lists/` | Integer board ID; `search`, `priority`, `category`, `story_point` | 200 `BoardKanbanResponse` with board summary, ordered lists and non-archived cards | 400, 401, 404 | Columns/cards/search/filters; mocked; unauthenticated live 401 verified on board 1 only |
| GET | `/api/boards/{board_id}/filters/` | Integer board ID | 200 `BoardFilterOptionsResponse` | 401, 404 | Used priorities/categories/integer story points; mocked; authenticated live pending |
| GET | `/api/boards/{board_id}/status/` | Integer board ID | 200 `BoardStatusResponse` | 401, 404 | Server-computed sprint/board progress, capacity, timing; mocked; authenticated live pending |
| POST | `/api/boards/{board_id}/lists/` | Strict `BoardListCreateRequest`: required name (1–255), optional description/list_type/position/color; UI sends name + custom list_type | 201 `BoardListWithCards` | 400, 401, 403, 404 | Add list, draft preservation, duplicate-submit guard, refetch canonical lists; mocked; no live write |
| PATCH | `/api/boards/{board_id}/lists/{list_id}/` | Strict `PatchedBoardListUpdateRequest`: optional name (1–255), nonnegative integer position; at least one supplied | 200 `BoardListWithCards` | 400, 401, 403, 404 | Rename, drag and keyboard/menu list positioning; mocked; no live write |
| DELETE | `/api/boards/{board_id}/lists/{list_id}/` | Integer board/list IDs | 204 empty; cascades to contained cards | 401, 403, 404 | Explicit cascading-delete confirmation; mocked; no live write |

### Workspace context

The Sprint Board also consumes:

**GET `/api/boards/workspaces/{workspace_id}/`**

- Protected JWT endpoint.
- Integer workspace ID comes from `Board.workspace_id`.
- Success: 200 `WorkspaceDetail`.
- Workspace fields: `id`, `name`, `description`, `icon_id` (1–20), `is_archived`, `created_at`, `updated_at`.
- Documented error: 404.

The sidebar uses the actual returned workspace name. Unavailable details retain a clearly identified integer workspace ID.

Workspace fetching is gated until board metadata supplies the ID, cached by session/workspace, mocked-tested and not authenticated live-verified.

### API request and error handling

`apiRequest()` normalizes:

- HTTP 400, 401, 403, 404, 409, 429 and 5xx errors.
- Network errors.
- Timeout errors.
- Malformed successful JSON responses.

Error bodies stay `unknown`; they are never inserted as HTML or logged.

Empty successful responses return `undefined`. Endpoints expecting JSON reject these through Zod.

GET retries occur at most once, and only for network/5xx errors. Other errors, malformed data and writes are not automatically retried.

#### Protected 401 behavior

A protected 401:

1. Clears private queries.
2. Cancels in-flight requests.
3. Clears mutation cache.
4. Advances session scope.
5. Disables protected fetching.

An obsolete session's 401 cannot invalidate a newer session.

A 403 leaves the session and unrelated cached data intact.

---

## 2. DTO and Presentation Semantics

### Data validation

- DTOs preserve exact snake_case names, integer IDs, required/null distinctions and ISO date-times.
- Zod rejects wrong types, fractional IDs, fractional/negative points, unknown priorities and date-only strings.
- Unknown response fields are tolerated/stripped for additive compatibility.
- Unknown write fields are rejected.
- No data coercion or fabricated fallback is used.

### Board card fields

`BoardCard` computed fields, including `is_completed`, checklist counts/progress and timing, are documented as **strings**.

The frontend validates strings exactly and displays checklist summary text.

It does not:
- Coerce these values to booleans or numbers.
- Invent checklist items.
- Invent comments.

Backend clarification is needed before stronger completion or task-time behavior can consume these fields.

### IDs and task keys

- Card `id` remains `backendId: number`.
- UI IDs are `String(id)`.
- Display keys are derived using `formatTaskKey(id)`.
- List IDs use the same reversible form with integer `backendId`.
- Workspace and board IDs remain server-derived integers.
- Workspace name is loaded separately, with its ID as an explicit unavailable-name fallback.
- Drag IDs are namespaced by entity type to avoid list/card numeric ID collisions.

### Priority

Priority values are exactly:

- `critical`
- `very_high`
- `high`
- `medium`
- `low`
- `very_low`

One shared configuration provides ordering, English/Persian labels and colors.

Legacy `urgent` remains only for unrelated UI-kit examples. Sprint Board models, schemas, forms and fixtures cannot use it.

### Categories and story points

- A card has one `category: string`, never a category array.
- API filter choices come from the backend.
- Nullable story points remain null.
- Zero is serialized explicitly.
- Estimates accept integers only.

### Dates and timestamps

`due_date`, `created_at`, `updated_at` and `completed_at` retain exact timestamp strings and offsets in adapters.

Date display uses the timestamp's offset, preventing a near-midnight day shift.

Editing a due time requires:
- An explicit ISO date-time with Z/offset; or
- `null` to clear the date.

Unrelated changes do not rewrite dates.

Calendar-only input has been replaced with a timestamp-compatible field.

### List semantics and ordering

`list_type` provides semantics independently of name and position:

- `todo`
- `in_progress`
- `review`
- `done`
- `custom`

Only `done` maps to completed-list presentation.

Server positions determine order.

List movement patches only the moved list and refetches canonical data, without client reindexing.

### Lists, cards and search

- Lists responses include active lists and non-archived cards.
- No client archive inference is applied.
- Search covers server-defined title/description matching, not arbitrary fixture-only people search.
- Filtered results never supply sprint totals.
- Summary values always come from `/status/`.

---

## 3. Blockers and Discrepancies

### Membership and user data

GET members documents `member_id`, `display_name`, `avatar`, `bio`, `skills`, `role`, `role_display` and `joined_at` in prose without an envelope or field schemas/nullability.

No safe authenticated sample or backend-team agreement is available.

The following remain blocked:

- Membership fetching.
- Role-dependent capabilities.
- Roster avatars.
- My Work.

Task assignee names/IDs use documented nested `UserSummary` values. They are not passed off as board membership records or the current user.

API roster is explicitly unavailable.

### Notifications and other incomplete operations

Notifications, invitation links, recent items and several other operations lack response schemas.

The existing API-mode notification control says the contract is incomplete, rather than claiming an empty inbox.

No new unrelated screen was created to consume those endpoints.

### Board deletion

Board DELETE is:

`/api/boards/{board_id}/delete/`

It is not DELETE on the detail URL in the prompt.

The Sprint Board branch has no board-delete interface, so neither path is called.

### Authorization and permissions

No capability/current-user response is agreed.

List writes are endpoint-backed attempts and the backend decides authorization.

A 403 is shown without losing the draft or expiring the session.

No privileged board-owner UI role was introduced.

List position collision/reindex semantics and concurrent update conflicts still need authenticated verification/backend agreement.

### Previously expected shared files

The stated prior workflow/helper/auth/proxy files were absent on the Sprint Board branch.

The requested shared entry points were created, preserving existing Vite settings. No previous auth pages were changed.

### Sprint Board documentation references

See:

- [All 59 operations](api-coverage.md)
- [Backend gaps](api-gaps.md)
- [Integration workflow](api-integration-workflow.md)
- [Verification](testing.md)

---

# Part 2 — Authentication API Integration

## 4. Authentication API Overview

The frontend separately implements the KarBoard authentication endpoints.

Authoritative interactive documentation: https://api.karboard.fpna.ir/api/docs/  
OpenAPI schema: https://api.karboard.fpna.ir/api/schema/

### 4.1 CAPTCHA

| Item | Contract |
|---|---|
| Operation | `accounts_captcha_retrieve` |
| Method / path | `GET /api/accounts/captcha/` |
| Success `200` (observed) | `{ "captcha_key": string, "captcha_image": string }` |
| Image URL | Absolute `…/captcha/image/<key>/` (proxied locally as `/captcha/…`) |

### 4.2 Login

| Item | Contract |
|---|---|
| Operation | `accounts_login_create` |
| Method / path | `POST /api/accounts/login/` |
| Docs | https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create |
| Request (`LoginRequest`) | `{ "phone": string, "password": string }` |
| Success `200` (`Login`) | `{ "phone": string }` |
| Observed error `400` | `{ "non_field_errors": ["Invalid phone number or password."] }` |

### 4.3 Send OTP

| Item | Contract |
|---|---|
| Operation | `accounts_send_otp_create` |
| Method / path | `POST /api/accounts/send-otp/` |
| Request (`SendOTPRequest`) | `{ "phone": string, "captcha_key": string, "captcha_value": string }` |
| Success `201` (`SendOTP`) | `{ "phone": string }` |
| Observed error `400` (missing captcha) | `{ "captcha_key": ["This field is required."], "captcha_value": ["This field is required."] }` |

### 4.4 Register

| Item | Contract |
|---|---|
| Operation | `accounts_register_create` |
| Method / path | `POST /api/accounts/register/` |
| Docs | https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create |
| Request (`RegisterRequest`) | `{ "phone": string, "otp": string, "password": string, "confirm_password": string }` |
| Success `201` (`Register`) | `{ "id": number, "phone_number": string, "created_at": string }` |

### 4.5 Forgot Password

| Item | Contract |
|---|---|
| Operation | `accounts_password_forgot_create` |
| Method / path | `POST /api/accounts/password/forgot/` |
| Request | `{ "phone": string }` |
| Success `201` | `{ "phone": string }` |
| Observed error `400` | `{ "phone": ["User with this phone does not exist."] }` |

**Known gap:**

The OpenAPI/live request body is phone-only.

The password-reset UI still requires CAPTCHA (the same widget as signup) before Send SMS; however, CAPTCHA is not sent to this endpoint.

This means the frontend CAPTCHA requirement is not currently backed by a corresponding CAPTCHA field in the documented password-forgot request contract.

### 4.6 Password Verify OTP

| Item | Contract |
|---|---|
| Operation | `accounts_password_verify_otp_create` |
| Method / path | `POST /api/accounts/password/verify-otp/` |
| Request | `{ "phone": string, "otp": string }` |
| Success `201` | `{ "phone": string, "otp": string }` |

### 4.7 Password Reset

| Item | Contract |
|---|---|
| Operation | `accounts_password_reset_create` |
| Method / path | `POST /api/accounts/password/reset/` |
| Request | `{ "phone": string, "password": string, "password_confirm": string }` |
| Password requirements | `password` / `password_confirm` minimum length 8 |
| Success `201` | `{ "phone": string }` |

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

Tokens are **not** part of the documented `Login` schema.

If the live response includes `access` / `refresh`, they are kept in memory only, not in `localStorage`.

### Mock authentication

A provisional mock adapter remains at:

`src/features/auth/api/mock-auth-api.ts`

It is intended for unit tests only.

---

# Part 3 — Remaining Integration Work

## 6. Still Needed for Later Features

The following items remain outside the currently documented and consumed integration scope:

- Logout (`refresh`).
- Token refresh.
- Profile DTOs.
- Board/sprint/burndown/retrospective contracts.
- Distinct unauthenticated versus forbidden handling once protected routes exist.
- Production base URL / CORS assumptions when not using the local Vite proxy.
- Optional CAPTCHA fields on `password/forgot/` if the backend wants server-side bot checks for reset SMS.

## 7. Verification Status and Limitations

The Sprint Board API integration and authentication integration have different verification scopes.

### Sprint Board

- The supplied OpenAPI contract was compared against the live schema fetched on 2026-11-12.
- Parsed schema content matched exactly.
- Mocked HTTP, schema, hooks and browser tests were used for consumed Sprint Board functionality.
- Unauthenticated live 401 behavior was verified for the boards endpoint and board 1 lists endpoint.
- Authenticated responses and mutations remain unverified.
- No live mutations were performed.

### Authentication

- CAPTCHA, login, OTP, registration and password-recovery contracts are documented separately.
- Some response/error bodies are based on observed responses, as identified in the endpoint tables.
- The login response does not document access/refresh tokens.
- The password-forgot CAPTCHA requirement remains a documented contract gap.

### General limitations

- Authenticated API behavior must not be described as fully live-verified.
- Incomplete backend schemas must not be treated as confirmed empty data.
- Missing backend contracts must not be replaced with invented frontend assumptions.
- Production deployment, CORS, cookie and CSRF behavior require agreement with the responsible server/backend team.

---

**End of API Integration Status**