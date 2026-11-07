# API integration status

Authoritative interactive docs: <https://api.karboard.fpna.ir/api/docs/>  
OpenAPI schema: <https://api.karboard.fpna.ir/api/schema/>  
Login operation: <https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create>

## Consumed: Auth login

| Item | Contract |
| --- | --- |
| Operation | `accounts_login_create` |
| Method / path | `POST /api/accounts/login/` |
| Request (`LoginRequest`) | `{ "phone": string, "password": string }` (both required, minLength 1) |
| Success `200` (`Login`) | `{ "phone": string }` |
| Observed error `400` | `{ "non_field_errors": ["Invalid phone number or password."] }` |
| Auth scheme | Optional `jwtAuth` bearer; login itself allows anonymous (`security: jwtAuth \| {}`) |
| Credentials | Browser `fetch` uses `credentials: "include"` in case the server sets cookies |

Frontend adapter: `src/features/auth/api/auth-api.ts`.  
Transport helper: `src/shared/api/http.ts`.  
Local development: empty `VITE_API_BASE_URL` + Vite proxy `/api` → `https://api.karboard.fpna.ir`.

Tokens are **not** part of the documented `Login` schema. If the live response includes `access` / `refresh`, they are kept in memory only (not `localStorage`). Cookie-vs-body session semantics should be confirmed with backend if profile calls require a bearer header.

A provisional mock adapter remains at `src/features/auth/api/mock-auth-api.ts` for unit tests only.

## Still needed for later features

- Logout (`refresh`), token refresh, profile DTOs, board/sprint/burndown/retrospective contracts.
- Distinct unauthenticated vs forbidden handling once protected routes exist.
- Production base URL / CORS assumptions when not using the local Vite proxy.
