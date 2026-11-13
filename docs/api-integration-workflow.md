# Frontend API integration workflow

This workflow was absent on `feature/sprint-board` at the start of the Sprint Board integration.
The referenced `src/shared/api/http.ts`, `src/shared/config/env.ts`, authentication pages and Vite
proxy entries were also absent. This change creates the requested shared paths and `apiRequest()`
entry point; it does not replace an existing client or authentication implementation. The supplied
AGENTS.md remains unchanged. The README remains unchanged as requested.

This describes the implementation baseline. A later fetch found login/shared-transport additions
on `origin/develop` (`d146c96`); follow the [develop compatibility review](sprint-board-api-report.md#j-develop-compatibility-review-2026-11-13)
when combining the branches. Login's transport and token state require explicit reconciliation.

1. Inspect the supplied OpenAPI baseline and existing consumed contracts in [api-contract.md](api-contract.md).
   Compare safe live behavior, then record discrepancies. An unexpected response does not authorize
   inventing or coercing a different contract. Obtain backend-team agreement for ambiguous changes.
2. Add focused Zod schemas in the consuming feature. Read schemas validate documented required/null
   fields and ignore additive unknown keys. Writes use strict schemas to reject unsupported fields.
   Parse errors name field paths without logging response contents.
3. Map snake_case DTOs to presentation models in a feature adapter. Keep backend integer IDs;
   presentation IDs are reversible decimal strings where the existing components need strings.
4. Use `apiRequest()` for native Fetch, JSON, credentials, cancellation, timeout and normalized errors.
   Mark protected calls explicitly. Public calls do not consult the optional token provider.
5. Use application QueryClient and feature key factories/hooks. Include session scope, board ID and
   every server filter. Do not copy server data into the demo reducer. Mutations are never retried
   automatically. Reconcile confirmed list fields in matching caches, then invalidate that board's queries; preserve each filtered cache's card subset.
6. Keep transient selection, dialogs, filters and form drafts local. Preserve failed drafts, show
   meaningful errors and gate unsupported operations through board capabilities. Never fall back to fixtures.
7. Test schemas/adapters/transport/hooks with Vitest and browser behavior with Playwright `page.route()`.
   Label these tests mocked. Login → action → result integration remains a separate authorized test
   stage; do not claim browser mocks prove backend permissions or authentication.
8. Update contract, gap, dependency, testing and architecture records, inspect the full diff, and write
   an ignored contributor handoff. Humans submit/review/merge/release; no automatic publication.

Local setup uses Bun's committed lockfile and the existing Vite pipeline. Empty `VITE_API_BASE_URL`
uses `/api/...`; Vite proxies `/api` and `/captcha` to `https://api.karboard.fpna.ir`. Existing
loopback, strict-port, React and Tailwind settings remain. Preview/production do not use this proxy.

The API defaults to cookie-compatible `credentials: 'include'`. Swagger documents JWT Bearer;
`setTokenProvider()` allows an optional replaceable provider. Login/refresh/logout are deferred.
The server's cookie/CSRF contract remains unverified; do not infer a CSRF cookie/header name. A host
integrating cookie writes must supply the agreed header via shared request options and verify it
with the backend. Do not disable CSRF or store credentials in URLs, Vite variables or localStorage.

## Supplying an already obtained session

The hosting authentication integration can import `setTokenProvider` from
`src/shared/api/session.ts` and supply a closure returning the current access token (or null).
The provider may be asynchronous. The token must come from an independently authorized login flow
and stay in memory. Call `setTokenProvider()` again on login/logout/account changes to advance the
cache scope and clear private data. Do not write the token into source, public environment, URL,
console output or persistent storage. Protected cookie-only calls work with the default null provider;
the server must independently support that session/CSRF arrangement.

For local development only, an authorized developer can load `/src/shared/api/session.ts` through
Vite's module loader and set the provider in that page's memory. No window-global token setter or
credential form is shipped. A page reload discards the injection. The production bundle exposes no
development credential interface. This is an integration seam, not an implemented login system.
