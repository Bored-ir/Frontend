# Frontend API integration workflow

Use the supplied KarBoard API (3).yaml with the current code, [contract](api-contract.md),
[gaps](api-gaps.md) and [coverage](api-coverage.md). Older integration reports describe historical
states and cannot establish current endpoint availability or live compatibility.

1. Inspect the latest YAML operation prose, requests, response schemas and permissions together.
   Record ambiguity rather than guessing identities or treating optional data as zero.
2. Validate unknown responses in feature schemas; tolerate additive fields, reject malformed known
   fields and use strict write schemas. Map DTOs to typed presentation models once.
3. Use shared `apiRequest` and the memory-only access token. Startup and protected 401s use the
   HttpOnly refresh cookie. A 403 remains a permission denial, and logout clears the local account
   state and asks the backend to revoke the cookie. Public calls omit the bearer token.
4. Use the single ApiProvider QueryClient. Feature keys include session, board and filters. Forward
   AbortSignals; clear private queries/mutations on account transitions and key private UI state.
5. Gate each action through board capabilities and preserve permission checks in controllers as
   well as forms, menus, pointer/keyboard drag. Resolve product/API permission conflicts explicitly.
6. Serialize writes without automatic retry, reconcile canonical responses, then refetch affected
   queries. A failed read after a confirmed save must offer read retry without replaying the write.
   Preserve drafts on denial/network failure and distinguish saved state from pending UI.
7. Fetch full roster independently of filtered cards. Do not equate membership/user identities;
   assignment writes remain gated until the documented mapping exists. Completion uses the explicit
   boolean independently of lists and timestamps.
8. Run focused schemas/hooks/components, full appropriate local gates and affected mocked browser
   flows against the production build. Real integration needs an authorized isolated environment.
9. Update records and the ignored contributor handoff, inspect the full diff and leave reviewable
   changes. No commits, pushes, PR submission, merges or deployment without explicit authorization.

Bun owns the text lockfile; Vite explicitly runs under Bun. Empty VITE_API_BASE_URL uses root-relative
/api paths; the development proxy forwards /api and /captcha. Preview/production do not use that
proxy. Cookies/CSRF and deployment configuration require backend/infrastructure agreement.
