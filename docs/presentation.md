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

The access token stays in memory. A reload or new tab restores the session when the browser has a
valid HttpOnly refresh cookie. Browser regression tests exercise this flow with mocked APIs.

## Suggested five-to-seven-minute sequence

| Order | Screen / route                                                      | Show                                                                                                               | Boundary to explain                                                                       |
| ----- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| 1     | `/login` → `/home`                                                  | Login, glass dashboard, account greeting, workspace/board counts, recent workspaces and boards, working navigation | Requires the API and an authenticated account. Summary data comes from responses.         |
| 2     | `/workspaces`                                                       | Search, sorting, grid/list views, workspace creation                                                               | Creation uses the API; validation/failed saves retain input.                              |
| 3     | `/workspaces/:id`                                                   | Workspace details, board list, weighted completion, recent activity, Create Board                                  | Partial statistics are unavailable; activity is a bounded recent sample.                  |
| 4     | `/boards` → `/boards/starred`                                       | Search, access filter, star/unstar, starred results and empty state                                                | Favorites are saved on this device and are not synchronized to the server.                |
| 5     | `/boards/:id`                                                       | The selected board's Kanban, archive state, current sprint and workspace navigation                                | Reads and writes use the authenticated API and depend on board permissions.               |
| 6     | `/sprint-board?mode=demo`                                           | Sample Home, Boards, sprint board, Burndown, Retrospective, cards, comments and local editing                      | Synthetic local demo; changes reset on reload. Unauthenticated `/home` still needs login. |
| 7     | Home/directories in dark mode and Persian, then narrow the viewport | Shared theme/language, RTL alignment, responsive navigation, modal keyboard behavior                               | Use UI controls to preserve the current login session.                                    |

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

The API Sprint Board at `/boards/:id` also opens via `/sprint-board?board=<id>`. It connects list and
task writes, checklist actions and comments. Adding or replacing task assignees requires an API
mapping from roster entries to user IDs. Live server behavior still needs verification in an authorized
test environment. Use the explicit demo route for interactions with synthetic tasks. The UI kit
burndown shows synthetic chart data. Membership management, invitations, real-time updates and
server favorites remain outside the presentation scope.

The retrospective route is available through the development server and is omitted from production
routing. See [API gaps](api-gaps.md), [directory scope](product/catalog.md) and
[verification](testing.md) for detailed evidence and limitations.
