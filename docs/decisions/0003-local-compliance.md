# ADR 0003: Local compliance safeguards

- Date: 2026-10-30
- Status: Implemented locally; hosted CI and external product/reporting inputs remain pending.
- Scope: The user authorized feasible fixes from the AGENTS.md compliance audit. Policy is unchanged.

## Browser preview lifecycle

The Playwright shell-managed `bun run preview` completed assertions but could hang on Windows
process-tree teardown. `scripts/playwright.ts` now starts Vite through its programmatic preview
API inside the pinned Bun process, runs Playwright under Node, and awaits Vite close in `finally`.
SIGINT/SIGTERM abort the owned runner before cleanup. Port 4173 stays strict and occupied ports
fail; an existing server is never reused. No replacement server, bundler or dependency is added.

Run browser tests through `bun run test:e2e`; directly invoking the Playwright CLI no longer starts
a server. Install/help/list commands do not start preview. The build must already exist.
Both successful assertions and runner failures must release the port and propagate failure status.
Browser cases use two workers after measuring the one-worker browser command at 29.26 seconds.
Contexts and evidence paths are isolated; the complete current local aggregate subsequently passed
in 26.58 seconds. This is frontend timing, not full-project/backend timing.

## Application render recovery

`AppErrorBoundary` surrounds App under StrictMode. It focuses a generic recovery heading, permits
a fresh render attempt and offers a normal link to the kit. Copy supports English and Persian RTL.
It does not display error messages, stack traces, request content, tokens or query parameters.
Retry only recovers if the failing child can render; repeated failures retain the recovery state.
An app remount can lose in-memory form state; the UI does not claim that drafts are preserved.

The root's `onCaughtError` deliberately avoids React's default raw caught-error console output.
The visible recovery state is the current user feedback. No reporting provider, global listener,
analytics, persistent error store or network transport is introduced without an agreed service.
Uncaught async/event errors and server/network states remain separate responsibilities.

Before connecting reporting, agree on the provider, public configuration, environments, consent/data
handling, retention, release tags, an allowlisted payload, and secure source-map access. Never send
the raw error, component stack, URL/query, request/response bodies or personal form content by
default. Verify sanitization and actual capture in an approved non-production environment.
Boundary regression tests establish local recovery/privacy behavior, not remote reporting.

## CI and review

The [workflow](../../.github/workflows/frontend.yml) runs existing checks with full history and
explicit required base/head refs, exact repository runtimes, pinned action commits, read-only
permissions and limited failure artifacts. It uses the default pinned Chromium on Ubuntu 24.04.
See [CI details and action provenance](../ci-requirements.md).

Humans still submit/approve/integrate, activate required checks and verify protections. No commit,
push, PR submission, remote setting change or deployment is implied by preparing these files.
