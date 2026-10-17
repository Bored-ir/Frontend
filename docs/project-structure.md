# Project structure

All paths start at the standalone frontend root containing `AGENTS.md`, `package.json` and `bun.lock`.
There is no parent workspace or nested frontend package.

| Location                                                 | Ownership and current content                                                         |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `src/main.tsx`                                           | React mount and global CSS import.                                                    |
| `src/app/App.tsx`, `App.test.tsx`                        | Implemented readiness shell and component smoke check.                                |
| `src/app/styles/global.css`                              | Tailwind import, system font, neutral document defaults.                              |
| `src/app/routes/`, `providers/`, `layouts/`              | Reserved future composition boundaries.                                               |
| `src/shared/ui/primitives/`, `feedback/`, `overlays/`    | Reserved accessible domain-independent UI.                                            |
| `src/shared/api/`, `hooks/`, `lib/`, `types/`, `config/` | Reserved common transport and utilities.                                              |
| `src/assets/images/`, `icons/`, `fonts/`                 | Reserved build-managed licensed assets.                                               |
| `public/`                                                | Reserved only for assets needing stable public paths.                                 |
| `tests/setup.ts`                                         | Real DOM matchers and test cleanup.                                                   |
| `tests/e2e/bootstrap.spec.ts`                            | Production shell checks on desktop and mobile Chromium.                               |
| `tests/e2e/flows/`, `tests/fixtures/`                    | Reserved future integrated flows and synthetic fixtures.                              |
| `scripts/`                                               | Actual portable build, runtime, hygiene and aggregate orchestration; safeguard tests. |
| `docs/product/sources/`                                  | Reserved original FS/rubric files, currently unavailable.                             |
| `docs/decisions/`                                        | Bootstrap ADR.                                                                        |
| `docs/architecture/diagrams/`                            | Reserved project diagrams awaiting system/API decisions.                              |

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
