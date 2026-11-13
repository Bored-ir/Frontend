# API integration status

Authoritative interactive docs: <https://api.karboard.fpna.ir/api/docs/>  
OpenAPI schema: <https://api.karboard.fpna.ir/api/schema/>

## Read-only schema recheck (2026-11-13)

`GET /api/schema/` returned HTTP 200 (OpenAPI 3.0.3, API 1.0.0). No login, SMS,
registration or password mutation was sent. The earlier observed responses below are historical;
the current schema differs in these areas:

- `ForgotPasswordRequest` still requires only `phone`; it defines no CAPTCHA key or answer.
  `send-otp` requires both fields, but is a different operation and cannot substitute for forgot.
  The reset form's nonempty CAPTCHA check provides **no server-side CAPTCHA protection**. The
  backend and design owners must agree either a CAPTCHA-enabled reset contract or removal of this
  UI requirement. This stabilization preserves the existing presentation and phone-only request.
- Forgot, verify-OTP and reset now document `200` with `MessageResponse` (`{ message: string }`),
  rather than the earlier `201` phone/OTP bodies. Existing adapters fall back to submitted phone/OTP;
  their response DTOs and browser mocks still describe the older responses. Contract alignment
  and real integration verification remain pending.
- Login now documents `LoginResponse` with required `message`, `access` and `refresh`; register
  documents `RegisterResponse` with `id`, `phone_number`, `display_name` and `message`.
  The existing in-memory token handling remains unchanged. Protected request headers, refresh,
  logout, session restoration and private-data cleanup still need an agreed implemented flow.
- The five-minute OTP countdown remains a client display convention; this schema recheck does
  not establish server expiry semantics.

Login currently stops at its success toast: `src/app/App.tsx` implements auth pages and UI-kit
galleries, while `src/features/home/` and `src/features/boards/` contain reservations only.
There is no implemented, agreed post-login product destination. Connect success when the home/board
route and session flow are integrated; never redirect it to a gallery. Sprint-board
[PR #10](https://github.com/Bored-ir/Frontend/pull/10) and retrospective
[PR #7](https://github.com/Bored-ir/Frontend/pull/7) were both open and unmerged at this recheck;
their implementations were not imported.

## Consumed: Auth captcha

| Item                     | Contract                                                            |
| ------------------------ | ------------------------------------------------------------------- |
| Operation                | `accounts_captcha_retrieve`                                         |
| Method / path            | `GET /api/accounts/captcha/`                                        |
| Success `200` (observed) | `{ "captcha_key": string, "captcha_image": string }`                |
| Image URL                | Absolute `…/captcha/image/<key>/` (proxied locally as `/captcha/…`) |

## Consumed: Auth login

| Item                     | Contract                                                             |
| ------------------------ | -------------------------------------------------------------------- |
| Operation                | `accounts_login_create`                                              |
| Method / path            | `POST /api/accounts/login/`                                          |
| Docs                     | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create> |
| Request (`LoginRequest`) | `{ "phone": string, "password": string }`                            |
| Success `200` (`Login`)  | `{ "phone": string }`                                                |
| Observed error `400`     | `{ "non_field_errors": ["Invalid phone number or password."] }`      |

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

The adapter keeps `access` / `refresh` in memory only (not `localStorage`). See the dated schema
recheck above for the current token response contract.

A provisional mock adapter remains at `src/features/auth/api/mock-auth-api.ts` for unit tests only.

## Still needed for later features

- Logout (`refresh`), token refresh, profile DTOs, board/sprint/burndown/retrospective contracts.
- Distinct unauthenticated vs forbidden handling once protected routes exist.
- Production base URL / CORS assumptions when not using the local Vite proxy.
- Backend/design decision on reset CAPTCHA protection and its UI requirement, as detailed above.
