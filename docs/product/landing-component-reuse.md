# Landing page component reuse map

Phase 1 through Phase 4 record which production KarBoard components the public landing page
reuses. Embedded product interfaces must keep the existing design system. Marketing layout
may surround those interfaces; it must not restyle cards, lists, charts, or popovers.

Reuse order: production component unchanged, then a landing copy of that component, then a
presentation adapter around the copy, then a new component only when no production equivalent
exists. Production page and feature folders stay unchanged.

## Hero Kanban preview

| Role                   | Production source                                                                                                                                                  | Landing use                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| Presentation adapter   | `src/features/landing/components/LandingKanbanPreview.tsx`                                                                                                         | Isolated demo state, no auth, no API writes |
| Demo board state       | Copied from `src/features/boards/hooks/useDemoSprintBoard.ts` into `useLandingDemoSprintBoard`                                                                     | In-memory fixture session                   |
| Sample board data      | `src/features/boards/lib/sprint-board-fixture.ts`, `src/features/landing/landing-preview-fixture.ts`                                                               | Three lists and three cards for the hero    |
| List composition       | `src/features/boards/components/BoardColumns.tsx`                                                                                                                  | Real sprint lists and mobile status tabs    |
| Column primitive       | `src/shared/ui/compositions/KanbanColumn.tsx`                                                                                                                      | Glass sprint columns                        |
| Task card              | `src/features/boards/components/SprintTaskCard.tsx`                                                                                                                | Production card chrome                      |
| Card styles            | `src/features/boards/components/sprint-task-card.css`                                                                                                              | Unchanged                                   |
| Board styles           | `src/app/styles/sprint-board.css`, `src/app/styles/sprint-board-interactions.css`                                                                                  | Unchanged product CSS                       |
| Drag and keyboard move | `src/features/boards/components/BoardDragProvider.tsx`, `src/features/boards/components/BoardDragTargets.tsx`                                                      | Same interaction model                      |
| Task details           | `src/features/tasks/components/TaskDetailsPanel.tsx`                                                                                                               | Demo details panel                          |
| Create / list dialogs  | `src/features/tasks/components/CreateTaskModal.tsx`, `src/features/boards/components/ListNameModal.tsx`, `src/features/boards/components/DeleteBoardListModal.tsx` | Local demo mutations only                   |
| Shared card atoms      | `src/shared/ui/primitives/Avatar.tsx`, `src/shared/ui/primitives/Badge.tsx`, `src/shared/ui/primitives/Progress.tsx`, `src/shared/ui/primitives/Button.tsx`        | Used through the production card and column |

`SprintBoardView` in `src/app/pages/SprintBoardPage.tsx` is the full authenticated board.
The landing adapter does not mount it, because that view depends on session, React Query,
workspace chrome, and API board theme. The adapter reuses the same presentational board
pieces and demo controller instead.

## Phase 2 reuse map

| Component name            | Original source file                                                                          | Dependencies                                     | Reusability status          | Required adapter                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------ |
| Workspace navigation      | `src/app/layouts/AppSidebar.tsx`                                                              | `FloatingSidebar`, catalog workspace list        | Direct with static props    | `LandingWorkspaceShowcase` supplies sample workspaces on a static home surface |
| Home dashboard            | Copied from `HomePage.tsx` markup into `LandingHomeDashboard`                                 | `HomeSections`, greeting, date chip              | Landing copy                | Fixture home data on a static, inert surface                                   |
| Home workspace tiles      | `src/features/home/components/HomeSections.tsx` (`RecentWorkspaces`, `ShortcutSection`)       | Home types, entity icons                         | Direct                      | Fixture workspaces; preview is inert                                           |
| Starred / recent boards   | `src/features/home/components/HomeSections.tsx` (`RecentBoards`)                              | Home board type, star button                     | Direct                      | Fixture starred ids; preview is inert                                          |
| Board cards               | `src/features/catalog/components/BoardEntry.tsx`                                              | `FavoriteButton`, `FavoritesProvider`, progress  | Used through `RecentBoards` | In-memory `FavoritesProvider` with `accountId={null}`                          |
| Kanban lists and cards    | `BoardColumns`, `SprintTaskCard`, `BoardDragProvider`                                         | Demo board hook, board CSS                       | Direct                      | Compact three-list hero preview in `LandingKanbanPreview`                      |
| Task details              | `TaskDetailsPanel`                                                                            | Checklists, comments, attachments, priority      | Direct                      | Isolated demo task state from the hero preview                                 |
| Sprint header and metrics | `src/features/boards/components/SprintBoardHeader.tsx`, `SprintSummary.tsx`                   | Board filters, progress primitives               | Direct                      | Demo board data; heading stays inside the product frame                        |
| Burndown page and chart   | `src/features/burndown/components/BurndownPage.tsx`, `src/shared/ui/charts/BurndownChart.tsx` | Local `useBurndownBoard` mock, StatCard, filters | Direct                      | Landing language/theme configuration; sample notice remains visible            |

Catalog pages (`WorkspacesPage`, `WorkspacePage`, `BoardsPage`) fetch through React Query
and session. The landing workspace showcase therefore copies the production home dashboard
and reuses `HomeSections` and `AppSidebar` with fixture props instead of mounting those pages.

`SprintBoardNavigation` always calls the app router. The workspace showcase therefore
reuses `AppSidebar` on a static, non-interactive home surface.

The shared gallery card `src/shared/ui/primitives/TaskCard.tsx` is not the sprint board
card. Landing Kanban uses `SprintTaskCard`.

## Phase 3 reuse map

| Component name            | Original source file                                                  | Reuse                                    | Adapter                                                       |
| ------------------------- | --------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------- |
| Notification popover      | `src/features/notification/components/NotificationPopover.tsx`        | Copied into `LandingNotificationPopover` | `useLandingNotifications`; View all stays in the dropdown     |
| Notification row          | `src/features/notification/components/NotificationRow.tsx`            | Copied into `LandingNotificationRow`     | Same markup and CSS; click marks read and stays on `/`        |
| Activity timeline         | `src/features/activity-logs/ActivityLogsPage.tsx`                     | Direct                                   | Fixture `TimelineEntry` values; manager-only caption          |
| Member avatars and invite | `src/features/boards/components/BoardHeaderMembers.tsx`               | Copied into `LandingBoardMembers`        | Fixture roster; invite stays local                            |
| Invitation dialog         | `src/features/boards/components/InviteToBoardDialog.tsx`              | Copied into `LandingInviteDialog`        | Same dialog chrome; no `boardApi.invite` call                 |
| Collaborator roles        | `src/features/boards/components/settings/BoardCollaboratorsModal.tsx` | Direct with `apiMode={false}`            | Role badges only; no role mutation                            |
| Retrospective board       | `src/features/retrospectives/components/RetrospectivePage.tsx`        | Direct                                   | Landing language/theme, owner demo context, `sprintSelection` |
| Retrospective cards       | `src/features/retrospectives/components/RetrospectiveCard.tsx`        | Direct through `RetrospectivePage`       | Local reactions, review, anonymous cards, and comments        |

`NotificationPopover`, `NotificationRow`, `BoardHeaderMembers`, and `InviteToBoardDialog` stay
unchanged. The landing copies keep the same markup and CSS, and they use local demo state so a
signed-in visitor does not load private notifications or send invitations from `/`. The collaboration
showcase uses the notification dropdown only; Activity Logs fill the collaboration stage.

The signed-in board uses `ApiRetrospectivePage`. That page requires session queries, so the landing
showcase reuses the local `RetrospectivePage` board, which shares `RetrospectiveCard` and
`RetrospectiveShell`. Preview-board lists stay `What went well`, `What went wrong`, and
`How to improve`. Reordering and publish/lock controls from the API board are not on this local page.

## Phase 4 presentation

| Landing section    | Production components reused                                         | Adapter need                                                                            |
| ------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Workspace          | `AppSidebar`, copied home dashboard, `HomeSections`                  | Editorial header plus a wide capped frame; narrow screens show the home dashboard first |
| Task management    | `SprintTaskCard`, `TaskDetailsPanel`                                 | Compact reverse split; details stay local                                               |
| Sprint             | `SprintBoardHeader`, `SprintSummary`                                 | Split layout with a standard-width metrics frame                                        |
| Burndown           | `BurndownPage`                                                       | Editorial header plus a wide capped chart frame                                         |
| Collaboration      | Activity logs, notification dropdown, members                        | Light purple band with editorial header and a wide capped activity frame                |
| Retrospective      | `RetrospectivePage`                                                  | Editorial header plus a wide capped board frame                                         |
| FAQ                | None                                                                 | Split heading and accessible accordion                                                  |
| Final CTA / footer | Marketing layout only; reuse `KarBoardMark` and existing auth routes | Language switch reuses the landing language state                                       |

## Shared UI already used by production surfaces

- Avatars: `src/shared/ui/primitives/Avatar.tsx`
- Badges and priority chips: `src/shared/ui/primitives/Badge.tsx`
- Buttons: `src/shared/ui/primitives/Button.tsx`
- Progress: `src/shared/ui/primitives/Progress.tsx`
- Icons: `src/shared/ui/primitives/icons.tsx`
- Glass surfaces: `src/shared/ui/glass.ts`

Later landing sections must import these through the production feature components rather
than restyling marketing substitutes.
