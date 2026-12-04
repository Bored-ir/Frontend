# API integration status

Authoritative interactive docs: <https://api.karboard.fpna.ir/api/docs/>  
OpenAPI schema: <https://api.karboard.fpna.ir/api/schema/>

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

| Item                             | Contract                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Operation                        | `accounts_register_create`                                                                                                       |
| Method / path                    | `POST /api/accounts/register/`                                                                                                   |
| Docs                             | <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create>                                                          |
| Request (`RegisterRequest`)      | `{ "phone": string, "otp": string, "password": string, "confirm_password": string }`                                             |
| Password policy (observed `400`) | `{ "password": ["Password must contain at least 8 characters including uppercase, lowercase, number, and special character."] }` |
| Success `201` (`Register`)       | `{ "id": number, "phone_number": string, "created_at": string }`                                                                 |

Frontend adapter: `src/features/auth/api/auth-api.ts`.  
Transport helper: `src/shared/api/http.ts`.  
Local development: empty `VITE_API_BASE_URL` + Vite proxy `/api` and `/captcha` → `https://api.karboard.fpna.ir`.

Tokens are **not** part of the documented `Login` schema. If the live response includes `access` / `refresh`, they are kept in memory only (not `localStorage`).

A provisional mock adapter remains at `src/features/auth/api/mock-auth-api.ts` for unit tests only.

## Still needed for later features

- Logout (`refresh`), token refresh, profile DTOs, board/sprint/burndown/retrospective contracts.
- Distinct unauthenticated vs forbidden handling once protected routes exist.
- Production base URL / CORS assumptions when not using the local Vite proxy.
