# API integration status

The `/sprint-board` working prototype is explicitly local-only. Its isolated fixture and React
reducer make no requests and reset on reload. `TaskInput` and board/task view models are frontend
contracts, not agreed server DTOs. Shared task creation accepts an async submission callback and
preserves drafts on failure, ready for a future approved adapter. No endpoint, authentication
mechanism, server persistence or optimistic remote success is implied. See
[prototype boundaries](product/sprint-board.md).

No endpoint schema, authentication contract, backend URL or authorized integration environment was
supplied. The shell makes no API requests. There are no provisional endpoints, DTOs, credentials,
or production fallbacks. Integration remains pending. UI-kit examples use deterministic synthetic
observations and local state only. They make no API requests and do not represent authenticated
users or server writes. Callers must supply permission decisions and agreed date/history semantics.

Before implementing an affected feature, obtain:

- Authoritative methods/paths, request/response schemas, stable identifiers, pagination and validation.
- Session versus token authentication, credential/CSRF policy, logout and expiry semantics, and distinct
  unauthenticated/forbidden/error behavior.
- Server capabilities for ordinary members/admins and concurrency/version conflict rules.
- Ordering and mutation semantics for columns/cards, rollback/reconciliation and idempotency rules.
- Board/sprint boundaries, completion identity, timezone/date-only handling and localized number input.
- Burndown baseline/history/scope/reopening semantics, missing values and accessible source data.
- Retrospective entry/comment/vote semantics and permission scope.
- Public API base paths, production serving/CORS assumptions, test accounts and isolated test services.

Record consumed contracts here or link the agreed schema as features arrive. Preserve useful input on
failure, never retry non-idempotent writes blindly, and report missing backend capabilities. A local
Vite proxy cannot define production authentication or fix server CORS. Nothing in this foundation
chooses server-side storage or backend architecture.
