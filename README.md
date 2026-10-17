# Tak-Ray frontend

Minimal React foundation for تک‌رای. The current page only announces infrastructure readiness in
Persian. Product screens, authentication and backend integration await approved Figma and API inputs.

## Setup

Use **Bun 1.4.3** ([official installation](https://bun.com/docs/installation)) and **Node.js 22.23.2**
([official downloads](https://nodejs.org/en/download)). `.node-version` and `.nvmrc` pin Node for
compatible version managers. Bun owns installation and `bun.lock`; Node runs ESLint, Prettier,
TypeScript, Vitest and Playwright for their supported runtime behavior. Vite runs explicitly in Bun.

The commands below work in Windows PowerShell, macOS and Linux terminals once both runtimes and Git
are on `PATH`. Check `bun --version` and `node --version` first. No global project CLIs are needed.

```text
bun install --frozen-lockfile
bun run test:e2e:install
bun run dev
```

Development serves `http://127.0.0.1:5173` with Vite HMR. An occupied port fails explicitly. The shell
requires no `.env` file, API server, credentials, external assets or network requests at runtime.
`.env.example` documents this; all future `VITE_*` configuration is public.

Browser downloads require network access. Playwright stores browsers in ignored `.local/browsers/`
on every platform; `PLAYWRIGHT_BROWSERS_PATH` can override this. Supported Linux machines may need
administrator-provisioned system browser libraries; see [testing](docs/testing.md). Pinned browser
provisioning was denied by the download provider with HTTP 403. The complete aggregate passed with
an explicit installed-Chrome override; see [actual results](docs/testing.md).

The bootstrap session used an official checksum-verified Linux Bun binary in
`.local/toolchain/bin/`, without a global installation. On this Linux checkout, add that directory to
the current shell's `PATH` or install the pinned Bun normally. Local binaries and caches are excluded
from the commit candidate.

## Commands

| Command                                   | Behavior                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| `bun run dev`                             | Vite development server explicitly under Bun.                              |
| `bun run format:check` / `bun run format` | Check formatting / deliberately format owned files.                        |
| `bun run lint`                            | ESLint correctness and React rules, zero warnings.                         |
| `bun run typecheck`                       | Strict app and tooling TypeScript checks, no emitted files.                |
| `bun run test:unit`                       | Non-watch Vitest: component smoke and Git hygiene regressions.             |
| `bun run test:e2e:install`                | Provision pinned Chromium and video helper.                                |
| `bun run build`                           | Typecheck, Vite production build under Bun, remove output markers.         |
| `bun run test:e2e`                        | Real browser checks against an existing production build.                  |
| `bun run preview`                         | Inspect `dist/` at `http://127.0.0.1:4173`; local use only.                |
| `bun run check:hygiene`                   | Dependency, reservation, candidate-file and artifact checks.               |
| `bun run check`                           | Sequential format → lint → unit → build (including types) → E2E → hygiene. |

Run `bun run build` before standalone E2E or preview. E2E starts its own preview server and refuses
an occupied port. The aggregate stops on any failure, including missing browsers. It does not install
dependencies/browsers or perform an advisory audit; provisioning and `bun audit` are separate.

React/React DOM **19.3.1**, TypeScript **6.0.3**, Tailwind **4.3.3**, Vite **8.3.4**, Vitest **5.0.5**
and Playwright **1.64.1** are pinned. See [dependencies](docs/dependencies.md) for every direct package,
compatibility evidence, alternatives and costs. TypeScript 7 is outside the selected linter's peer
range. Tailwind uses its v4 Vite plugin and CSS import; no PostCSS or legacy Tailwind config is needed.

## Layout and project status

This directory is the standalone frontend installation root. `src/app/` contains the shell;
`src/features/` reserves nine domains; `src/shared/` reserves domain-independent code. `scripts/`
implements checks, `tests/e2e/` holds browser smoke checks, and `docs/` records decisions and gaps.
See [project structure](docs/project-structure.md), [architecture](docs/frontend-architecture.md),
[API needs](docs/api-contract.md), [verification](docs/testing.md) and
[rubric status](docs/rubric-coverage.md).

`AGENTS.md` is the supplied policy, copied without byte changes and narrowly excluded from Prettier.
The generated Bun lockfile is also formatter-owned by Bun. Other source and documentation are checked.
`.gitkeep` tracks only empty reserved leaves; production `dist/` contains no markers or local notes.
No production assets, product workflows, API mocks or service integrations are installed.

Git is initialized at this root on `main`, with `origin` pointing to
[Bored-ir/Frontend](https://github.com/Bored-ir/Frontend). The cloned remote was empty, so the local
branch has no commits yet. Git may show `origin/main [gone]` until the initial branch is pushed;
this reflects the empty remote. Product files are in this root, without a nested clone directory.
Future work follows the branch and human review rules in `AGENTS.md`.
[CI requirements](docs/ci-requirements.md) describe the pending workflow and protection setup.
No CI success or deployment is implied.

## Human initial import

After reviewing files, provisioning the browser and obtaining a green `bun run check`, inspect
`git status --short --untracked-files=all` and `git status --ignored` to verify exclusions. Stage only
intended files, then inspect `git diff --cached --check` and `git diff --cached`. Keep `.local/`,
dependencies and reports excluded. The maintainer can then use
`git commit -m "chore(frontend): initialize project structure and tooling"`.
The repository and `origin` already exist; no additional clone or initialization is needed.
