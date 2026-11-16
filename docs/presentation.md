# Presentation walkthrough

Use the home, workspace and board directory flow as the main story. Follow with clearly labeled
prototype screens and a short responsive/Persian demonstration.

## Start the app

```text
bun install --frozen-lockfile
bun run dev --port 5174
```

Open <http://127.0.0.1:5174/login>. The development proxy forwards API requests to the configured
KarBoard backend. Use a prepared account and presentation workspace. No credentials or environment
file are committed. Port 5174 lets an existing development server keep using port 5173.

Login tokens stay in memory. Use the application's navigation after signing in; a hard reload or
another tab requires login again. Browser regression tests use deterministic mocked APIs and do
not prove that the current backend accepts every request.

## Suggested five-to-seven-minute sequence

| Order | Screen / route                                                      | Show                                                                                                               | Boundary to explain                                                               |
| ----- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| 1     | `/login` → `/home`                                                  | Login, glass dashboard, account greeting, workspace/board counts, recent workspaces and boards, working navigation | Requires the API and an authenticated account. Summary data comes from responses. |
| 2     | `/workspaces`                                                       | Search, sorting, grid/list views, workspace creation                                                               | Creation uses the API; validation/failed saves retain input.                      |
| 3     | `/workspaces/:id`                                                   | Workspace details, board list, weighted completion, recent activity, Create Board                                  | Partial statistics are unavailable; activity is a bounded recent sample.          |
| 4     | `/boards` → `/boards/starred`                                       | Search, access filter, star/unstar, starred results and empty state                                                | Favorites are saved on this device and are not synchronized to the server.        |
| 5     | `/boards/:id`                                                       | The selected board's actual details, archive state, current sprint and workspace navigation                        | This destination is a board overview; Kanban is on a separate route.              |
| 6     | `/sprint-board?mode=demo`                                           | Cards, task details, pointer/keyboard movement, comments, checklists and local editing                             | Synthetic local demo; changes reset on reload.                                    |
| 7     | Home/directories in dark mode and Persian, then narrow the viewport | Shared theme/language, RTL alignment, responsive navigation, modal keyboard behavior                               | Use UI controls to preserve the current login session.                            |

## Optional supporting screens

- `/signup` and `/reset-password`: API adapters and validation for CAPTCHA/SMS/password flows.
  The full browser checks intercept these APIs; real SMS delivery is not established by those tests.
- The shell's profile dialog reads the API profile. `/profile` and `/users/jordan-lee` are separate
  profile prototypes with synthetic data; edits are local and password changes are not submitted.
- `/dev/retrospective`: development-only local retrospective prototype. Show the three feedback
  categories and permission-state previews without describing them as server-enforced permissions.
- `/ui-kit` and `/ui-kit-glass`: reusable controls, accessible chart/table presentations, dialogs,
  form states, feedback, themes and Persian examples. Chart data is synthetic.
- `/ui-kit-sidebars` and `/ui-kit-header`: navigation design galleries.

## Presentation boundaries

The API Sprint Board at `/sprint-board?board=<id>` supports its documented reads and list operations;
live populated-card/schema compatibility remains a separate integration prerequisite. Use the
explicit demo route to present complete task interactions. Burndown in the UI kit is a chart
component demonstration, not connected sprint history. Membership/invitations, real-time updates,
server favorites and complete task-write integration are not implemented presentation claims.

The retrospective route is available through the development server and is omitted from production
routing. See [API gaps](api-gaps.md), [directory scope](product/catalog.md) and
[verification](testing.md) for detailed evidence and limitations.
