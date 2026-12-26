# Bored frontend / KarBoard UI kit

Start at `/login`; successful login opens `/home`. The authenticated app includes workspace and
board directories, workspace overview, board details and device-local favorites. See the
[presentation walkthrough](docs/presentation.md) for the suggested route order and API/demo boundaries.

The interactive demo is available at `/sprint-board?mode=demo`. From that sample workspace you can
open Home, My Boards, Burndown, Retrospective, and Activity Logs. Add `&theme=dark`, `&theme=light`,
`&lang=fa` or `&task=101` to inspect reference states. Demo lists, tasks, comments and checklists
reset on reload. `/boards/:id` and `/sprint-board?board=<id>` use the shared
authenticated session for board/task writes, independent completion/reopening, checklists and comments.
The complete roster loads separately; assignment additions await documented roster user IDs. See the
[Sprint Board guide](docs/product/sprint-board.md) and [API gaps](docs/api-gaps.md).

React, TypeScript and Tailwind frontend, using the foundation from `main` and the original UI kit
from `feature/ui-kit` (`b3cdc62`). Remaining integration gaps are documented per feature.

The reusable component galleries are available at `/ui-kit` and `/ui-kit-glass`. They include
metrics, progress, an accessible burndown chart, feedback/voting, checklist, activity, tables,
column and detail-panel compositions, and Persian/RTL examples. All example data is synthetic
and changes reset on reload. See the [component guide](src/shared/ui/README.md) and
[implemented audit plan](docs/product/ui-kit-audit.md). Product/API integration remains pending.

## Toolchain

Use Node.js **26.13.0 LTS**, npm **12.2.1** and Bun **1.4.4**. Direct packages and `bun.lock` are
pinned. Bun owns dependency installation; npm is available for tooling and does not install this
project's dependency graph. Vite runs explicitly under Bun; Node runs ESLint, Prettier, TypeScript,
Vitest and Playwright.

Vite **8.3.5**, React **19.3.1**, Tailwind **4.3.3**, Vitest **5.0.5** and Playwright **1.64.1** are
selected stable releases. TypeScript remains **6.0.3** because typescript-eslint **8.72.1** requires
TypeScript `<6.1`. See [dependency decisions](docs/dependencies.md).

## Windows PowerShell setup

From the repository root:

```powershell
./scripts/setup.ps1
. ./scripts/use-toolchain.ps1
bun run dev
```

The setup downloads the pinned Windows x64 runtimes to ignored `.local/toolchain/`, verifies Node's
official SHA-256 checksum and npm/Bun registry SHA-512 integrity, then installs the frozen lockfile.
It needs network access and `tar.exe`; it needs no administrator access or machine-wide PATH changes.
Dot-source `use-toolchain.ps1` in each new terminal to activate these versions for that terminal.
For an already provisioned checkout, `./scripts/dev.ps1` activates the toolchain and starts Vite.

## Other platforms / existing version managers

Install the exact [Node release](https://nodejs.org/en/download),
[npm release](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) and
[Bun release](https://bun.com/docs/installation), and put them on PATH. `.node-version` and `.nvmrc`
pin Node. The portable installer is Windows x64 only; standard Bun scripts are cross-platform.

```text
node --version
npm --version
bun --version
bun install --frozen-lockfile
bun run dev
```

## UI kit

- Original solid showcase: <http://127.0.0.1:5173/ui-kit>
- Original glass showcase: <http://127.0.0.1:5173/ui-kit-glass>
- Full-height sidebar designs: <http://127.0.0.1:5173/ui-kit-sidebars> — five switchable variations,
  light/dark modes, compact expansion, mobile preview and Persian/RTL. Open it with **Sidebar designs**
  in the `/ui-kit` header. See [the design guide](docs/product/sidebar-designs.md).
- `/` opens the public KarBoard landing page. Login remains at `/login`.

Both demos use the original shared controls, tokens and theme toggle. See the
[component guide](src/shared/ui/README.md). Import shared components directly and supply content
through props. The English/LTR showcases are development references; Persian/RTL product acceptance
and approved product screens remain separate work. No API, account or `.env` is needed to preview.

Vite listens on loopback with strict ports; stop an existing server before starting another.
Use `./scripts/dev.ps1 -Port 5174` when a second local preview is needed. HMR stays enabled.

## Commands

| Command                                   | Behavior                                                             |
| ----------------------------------------- | -------------------------------------------------------------------- |
| `bun run dev`                             | Vite development server explicitly under Bun.                        |
| `bun run format:check` / `bun run format` | Check formatting / deliberately format owned files.                  |
| `bun run lint`                            | ESLint correctness and React rules, zero warnings.                   |
| `bun run typecheck`                       | Strict application and tooling TypeScript checks.                    |
| `bun run test:unit`                       | Non-watch Vitest component and hygiene tests.                        |
| `bun run test:e2e:install`                | Download pinned Chromium and video helper.                           |
| `bun run build`                           | Typecheck, build, remove reservation markers and check gzip budgets. |
| `bun run check:performance`               | Audit six local routes and public SEO using mobile Lighthouse.       |
| `bun run test:e2e`                        | Desktop/mobile product and internal UI kit browser checks.           |
| `bun run preview`                         | Local `dist/` preview on port 4173.                                  |
| `bun run check:hygiene`                   | Dependency records, markers, ignores and candidate/artifact checks.  |
| `bun run check`                           | Format, lint, unit, build (including types), E2E and hygiene.        |

Before the first full check, run `bun run test:e2e:install`. Browser downloads require network.
Supported Linux machines may also need Playwright system libraries. If a managed browser download
is unavailable, `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` or `msedge` explicitly uses that installed browser;
the default remains pinned Playwright Chromium. Build before running standalone E2E or preview.
`bun audit` is a separate network-dependent advisory check.

Run `bun run check:performance` after building and provisioning the pinned Chromium browser.
It runs separately after `bun run check` in CI. The 18 sequential local audits write JSON reports to
`test-results/lighthouse/`. The next Playwright run clears this directory. See
[production performance checks](docs/testing.md#production-performance-checks) for the limits
and interpretation.

The [frontend CI workflow](.github/workflows/frontend.yml) runs these gates with pinned runtimes,
default Chromium and mandatory candidate/history hygiene. Hosted execution and required-check
activation remain pending human integration; see [CI details](docs/ci-requirements.md).
The E2E wrapper serves the production build on port 4173 and builds a temporary preview with the
development galleries enabled on port 4174 for the internal UI kit suites. Use `bun run test:e2e`
to run the suites with both servers.

App render failures show a focused English/Persian recovery state with retry. External error
reporting still requires an agreed provider and sanitized payload; see
[the safeguard decision](docs/decisions/0003-local-compliance.md).

## Structure and branches

This is the standalone frontend installation root. `src/app/` owns composition and demo routes;
`src/shared/` contains reusable controls/hooks/config; `src/features/` reserves product domains.
`docs/` records architecture, APIs and dependencies; `scripts/` owns portable checks.

The UI-kit branch is `feature/ui-kit`; its PRs target `develop` under
[the established workflow](README.develop.md). The standalone tooling foundation comes from
`main` (`87a05c5`), which has an independent root history. Its files are included as ordinary
changes on the existing UI-kit ancestry, without an unrelated-history merge or force-push.
Human review and integration remain required.

Dependencies, toolchains, caches, reports, `dist/` and contributor handoffs remain ignored. Keep the
text Bun lockfile as the only dependency lockfile in this repository. See [AGENTS.md](AGENTS.md),
[architecture](docs/frontend-architecture.md), [testing](docs/testing.md) and
[local development](docs/local-development.md).

## Workspace and board directories

The authenticated shell supports `/home`, `/workspaces`, `/boards`, `/boards/starred`,
`/workspaces/:workspaceId` and `/boards/:boardId`. Access tokens stay in memory. A valid HttpOnly
refresh cookie restores the session on reload and keeps the current route. Normal product routes
use the configured API. `/boards/:id` opens that board’s API-backed Kanban view.
`/sprint-board?board=<id>` remains available as a legacy entry point. No production fixture fallback exists.
Stars are local device preferences scoped to a numeric account identity (session-only otherwise),
not server favorites. Theme/language preferences are shared across pages and portaled dialogs.

See [API contracts](docs/api-contract.md), [integration gaps](docs/api-gaps.md),
[design adaptations](docs/product/catalog.md) and [verification](docs/testing.md).
Mocked browser tests require no live account and create no real data. If pinned Chromium downloads
are unavailable, the existing `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` option runs installed Chrome
(document the actual version); provision FFmpeg for failure videos. This does not verify pinned
Chromium or replace real backend integration evidence.
