# Project structure

All paths start at the standalone frontend root containing `AGENTS.md`, `package.json` and `bun.lock`.
There is no parent workspace or nested frontend package.

| Location                                              | Ownership and current content                                                                      |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/main.tsx`                                        | React mount and global CSS import.                                                                 |
| `src/app/App.tsx`, `App.test.tsx`                     | Login + UI-kit route composition and smoke checks.                                                 |
| `src/features/auth/`                                  | Login UI (`components/login/`), live `api/auth-api.ts`, validation, types and login animations.    |
| `src/app/pages/`                                      | Solid/glass galleries, shared advanced examples and synthetic fixtures.                            |
| `src/app/styles/global.css`                           | Tailwind import, semantic light/dark tokens and shared geometry.                                   |
| `src/app/routes/`, `providers/`, `layouts/`           | Reserved future composition boundaries.                                                            |
| `src/shared/ui/primitives/`, `feedback/`, `overlays/` | Original shared controls, cards, dialogs, popovers and toasts.                                     |
| `src/shared/ui/charts/`, `compositions/`              | Data-driven chart and controlled feedback/checklist/activity/table/column compositions.            |
| `src/shared/hooks/`, `lib/`, `config/`                | Theme/pathname hooks, class helper, palettes and kit dimensions.                                   |
| `src/shared/api/`                                     | Shared HTTP transport (`http.ts`) and env-aware base URL helpers.                                  |
| `src/shared/types/`                                   | Reserved domain-independent shared types.                                                          |
| `src/assets/images/`, `icons/`, `fonts/`              | Build-managed licensed assets (e.g. login marble background).                                      |
| `public/`                                             | Reserved only for assets needing stable public paths.                                              |
| `tests/setup.ts`                                      | Real DOM matchers and test cleanup.                                                                |
| `tests/e2e/bootstrap.spec.ts`                         | Both production demos, themes, selection, modal keyboard/focus and route checks on desktop/mobile. |
| `tests/e2e/ui-kit-extension.spec.ts`, `contrast.ts`   | Extension interactions, nested overlays, RTL, responsive screenshots and computed contrast.        |
| `tests/e2e/flows/`                                    | Product flows (login → API).                                                                       |
| `tests/fixtures/`                                     | Reserved synthetic fixtures.                                                                       |
| `scripts/`                                            | Portable checks/build, safeguard tests and Windows setup/activation/dev scripts.                   |
| `docs/product/sources/`                               | Reserved original FS/rubric files, currently unavailable.                                          |
| `docs/decisions/`                                     | Bootstrap and UI-kit foundation decisions.                                                         |
| `docs/architecture/diagrams/`                         | Reserved project diagrams awaiting system/API decisions.                                           |

Every feature below reserves exactly `components/`, `hooks/`, `api/`, `types/` and `lib/`. None contains
an implemented product feature. Later tests live beside their implementation.

| Feature under `src/features/` | Ownership                                               |
| ----------------------------- | ------------------------------------------------------- |
| `auth/`                       | Login/session UI and agreed authentication integration. |
| `home/`                       | Recent activity and favorites overview.                 |
| `boards/`                     | Board metadata, columns and board-view coordination.    |
| `board-members/`              | Invitations, membership and role management.            |
| `tasks/`                      | Task cards, details, assignments and task comments.     |
| `sprints/`                    | Sprint selection/context and planning.                  |
| `burndown/`                   | Agreed sprint progress presentation.                    |
| `retrospectives/`             | Feedback, entries, retrospective comments and voting.   |
| `profile/`                    | Profile display/editing and verification UI.            |

App composition connects features. Features may use shared code; shared code must not import app or
features. Avoid cross-feature deep imports and generic comments/state/services dumping grounds.

`scripts/reservations.json` is the explicit 67-leaf reservation manifest. One zero-byte `.gitkeep`
tracks an otherwise empty reserved leaf. A leaf containing a real file or subdirectory has no marker.
Remove its marker when implementation arrives; never add empty source exports to preserve a folder.
No marker belongs in a parent, generated output, dependencies or `.local/`. Build removes only copied
output markers, retaining the source `public/.gitkeep`; hygiene inspects the result without mutation.

Local session baselines, tool downloads, browser binaries and contributor notes live under ignored
`.local/`. They are not product sources, CI artifacts or production assets. See the branch-only
handoff retention rules in `AGENTS.md`; no handoff branch is created during bootstrap.
