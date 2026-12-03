# Sprint Board prototype

The user authorized reproducing `Design-references/board-page/sprint board collage.png` on
2026-11-06. This supplied collage is the presentation specification for this implementation;
the original functional specification, approved clickable Figma and backend contract remain external
integration inputs. This authorization supersedes the earlier UI-kit-only exploration scope for this
screen. It does not establish server integration or Figma/rubric certification.

## Open and use

Run `bun run dev` and open `/sprint-board`. Both original kit headers link to the board.
`?theme=dark` and `?theme=light` choose Graphite Sunset and Warm Stone on entry; subsequent changes
use the existing saved theme preference. `?lang=fa` starts Persian/RTL. The header language button
switches between English and Persian. `?task=101` opens a reference task on entry.

- Use the header navigation button to collapse the initial desktop FloatingSidebar to the sidebar
  gallery's **76 px** icon rail. Its named links, tooltips, workspace and profile menus remain usable.
  The collapsed rail also has its own keyboard-accessible reopen button above the profile, returning
  focus to the persistent header toggle. Rail controls are centered with 44 px targets.
  Reopening restores the original attached layout, dimensions and glass surface with the same width
  transition. Mobile navigation opens in an animated drawer; the existing Modal owns backdrop
  dismissal, Escape, focus containment and return to the exact opener. Profile/workspace menus
  remain available in both presentations, including profile focus return. Crossing the
  mobile breakpoint closes navigation; desktop re-entry restores the inline presentation. Workspace and
  profile menus reuse the kit. Home opens the UI kit; sidebar designs remain accessible through
  the workspace menu. Roadmap, Reports and sign-out are explicitly unavailable.
- Search task title/key, category or assignee; filter by priority; sort by explicit order, title or
  priority; use My Work to inspect the sample Aria Chen assignment. These are ordinary local filters,
  with no semantic search or real user identity claim. Sprint-wide statistics ignore display filters.
  On mobile, each completed search keeps the current status tab if it has a match or reveals the first
  matching list in board order. Tab choices remain available while a search is active.
- Columns are real ordered entities. The plus after the columns validates a new name and appends
  a stable-ID list. Column menus add tasks, rename lists and move lists earlier/later. Renaming or
  moving the done column does not redefine completion; a new custom column is unfinished.
- Global, column and mobile creation actions open the same extracted CreateTaskModal. Column and
  mobile actions preselect their list. Required title/list, non-negative finite points, localized
  digits and non-empty subtask titles are validated without clearing the draft. Title length is a
  documented prototype input limit of 160 characters, not a claimed backend constraint. Empty points
  remain null. Deadlines use the shared Gregorian calendar with an explicit time. Existing offsets and subminute precision survive unrelated edits; a new deadline uses the displayed browser timezone.
- Subtasks are optional checklist steps inside the parent card, with a title and completion flag.
  They are not separate board cards and do not have independent assignees or statuses. The creation
  form explains this explicitly; checking all items does not automatically move the parent to Done.
- Cards open the Card details dialog directly. Change status to move a task, select board members,
  edit the deadline, toggle checklist items, edit the title or description, or add a comment.
  Empty descriptions are valid. Description and comment drafts stay with the task when details
  close. Escape dismisses nested popups before the card dialog. Closing returns focus to the card
  opener without changing the board scroll position. Copy opens a populated creation form.

## Local-only boundary

`src/features/boards/lib/sprint-board-fixture.ts` supplies deterministic sample entities and a frozen
October 2024 sprint snapshot matching the reference. `useSprintBoard` owns one in-memory reducer.
Creation, list ordering, task updates, comments and checklist edits reset on reload or route unmount.
The sidebar and creation footer identify this prototype explicitly. Only the established theme
preference is persisted. No board/task content, session credential or fake successful API response is
stored. No endpoints, network writes, authenticated permissions or backend concurrency are invented.

The prototype exercises editable task/list operations. Production adapters must supply authoritative
capabilities and permission-denial behavior before exposing real private data. The user-authorized
local drag behavior uses stable IDs and explicit `order` values. A future adapter still needs the
server ordering/concurrency/capability contract; no remote ordering or persistence is claimed.

## Presentation and reuse

The screen reuses FloatingSidebar, Button, Input controls, Badge/PriorityChip, Avatar/AvatarGroup,
ProgressBar/ProgressRing, DropdownMenu, DatePicker and Modal. Navigation and list containers use
the kit's shared glass treatment. Card details uses the solid theme surface in a native dialog.
Cards remain denser than the glass navigation and list surfaces. The original galleries retain their default card,
column and modal behavior. Their title/status demonstration uses the extracted task form in example
presentation, with its original labels and validation copy.

Sprint card markup/styles are owned by `features/boards/components/SprintTaskCard`; the shared
TaskCard no longer contains a sprint-only mode. Task detail styles are owned by the task feature.
Columns, panels and selectors expose named styling slots, and native refs identify task/search/
navigation focus targets. The document search shortcut works from initial body focus as well as
from board controls. On tablet, overview headings and metrics wrap within the space beside the
sidebar. Numeric ratios retain their reading order in Persian.

The expanded navigation uses the shared glass variant directly: 42% white / 48% graphite fills,
24 px blur, 150% saturation, frosted workspace/profile controls and a translucent selected link.
Its full-height shell follows `develop`; the current reference density uses 208 px desktop navigation
(192 px on tablet), collapsing to the existing 76 px rail. Board-specific sizing lives in
`src/app/styles/sprint-board.css` and `src/app/styles/sprint-board-navigation.css`.
The obsolete shared `layout="board"` mode and its dense, opaque selection overrides were removed.

List containers use `KanbanColumn surface="glass"` on desktop and mobile. Card details opens at
its final position, centered on larger screens and full-screen on narrow viewports. Long status
values wrap within the selector. Navigation remains on the physical left and the modal follows
the selected language direction.

Board typography uses three scoped sizes: 12 px metadata, 14 px controls and column headings,
and 16 px body and card titles, with larger page headings. Done-card titles use the same semantic
text token as unfinished tasks.

Cards have a stretched title action, independent menu action, persistent selection, keyboard focus,
fine-pointer hover elevation/glow and no surrounding layout movement. All transitions respect reduced
motion. Mobile uses status navigation, one full-width task list, a light-theme ring summary or dark
metric grid and a floating bottom navigation/create action. Both mobile themes expose all four actual
desktop metrics. Warm Stone retains the progress ring, allocated points and completed/total task
counts, adding compact StatCards for completed points and the cycle timeline. Graphite Sunset uses
all four StatCards. Values share the same computed snapshot; no extra metric history is invented.
Board overflow stays inside its region.

## Refinement and movement

All implementation and refinement work belongs to `feature/sprint-board`. The original migration
base was UI-kit commit `996a5fa27aa23ca0baf2c227ceb8bc4747362822`. After the UI kit was merged into
`develop`, the user authorized checking and publishing this feature branch. Its publication base is
`919a2fa128d670b69eacd5cb8594cf53855dcd64` from `origin/develop`, which has the identical source tree.
That initial publication advanced without a merge commit, rebase or file/index changes.

The November 12 alignment uses fetched `origin/develop` at `f08edf1`, including the latest header
gallery and full-height sidebar changes. A local merge preserves both routes and both verification
records; its conflicts are resolved. The previously prepared merge was completed as `e46a582` after
the user's publication instruction. Coupling and visual fixes are kept in a separate feature commit.
Publication targets `feature/sprint-board` only; integration-branch merging and release remain human
decisions.

- Desktop columns share available space equally between **10rem and 18rem** (160–288 px at the
  default font size), and cards fill their columns.
  Adding lists reduces spare space. Opening or closing a card leaves the column widths unchanged.
  The board viewport owns horizontal/vertical overflow; trackpad, native Shift+wheel, scrollbar and
  touch panning remain available. The plus stays after the ordered columns. Mobile retains one
  full-width active list and its horizontal status strip.
- Drag the column-header grip to reorder desktop lists; mobile status chips have their own list
  grips. Drag the card grip to reorder within a list or transfer to another. Blank list bodies are
  drop targets, including empty lists. On mobile, status chips also accept task drops and select the
  destination list. Target lines/outlines and a floating preview show the pending move.
- dnd-kit supplies pointer/touch/keyboard sensors, collision detection, overlay and automatic
  scrolling. Mouse/pen require 6 px movement; touch handles require a 250 ms hold with 5 px tolerance.
  Other card areas keep normal click/touch scrolling. Dragging a handle never opens details.
- Keyboard: focus a grip, Space/Enter to pick up, arrows to move, Space/Enter to drop, Escape to
  cancel. Focus returns to the moved entity. Column menus move lists earlier/later; card menus move
  cards earlier/later or to any other list, including hidden mobile lists. The status selector also
  remains available. Canceling changes no reducer state; a successful drop writes stable membership
  and unique explicit order values. Reduced motion disables movement/drop transitions.
- Card sorting is available in Manual order with display filters cleared. Other views explicitly
  explain how to enable reordering, avoiding an ambiguous edit of a filtered/sorted projection.
  Menu transfers and status changes remain available. Existing identities, completion flags,
  selection, comments and checklist content survive movement.
- Metadata buttons use scoped, centered icon/text layouts, minimum control heights, horizontal
  padding and wrapping labels. Shared Button defaults are unchanged; its optional React 19 ref is
  used by the drag handles. There is still a single CreateTaskModal/form for board and both galleries.

The initial acceptance inventory found shrinking columns (274 → 217 → 180 px while appending lists),
zero-padding metadata controls, no description editor or drag interactions, incomplete Warm Stone
metrics and navigation without modal dismissal/focus behavior. Initial creation, task selection,
status/checklist/comment and gallery interaction tests passed. The glass-gallery timeout was
independently reproduced in the preserved pre-board copy before refinements; see testing evidence.

## Visual limits

The 2048×1672 collage rasterizes several tiny labels and does not include source font/avatar assets.
The implementation uses the existing licensed system font stack, authored SVG set and initials
avatars rather than claiming exact photo/font identity. Ambiguous metric copy is replaced with
explicit current-snapshot quantities; no trend history is fabricated. The contextual sidebar card
discloses local state instead of inventing the pictured subscription service.

See `docs/testing.md` for actual checks and browser evidence. Screenshots of fixture flows establish
frontend behavior only, not integrated login, server permissions or backend compatibility.

## Feature change inventory

The inventory covers the migrated implementation and refinements relative to the publication base
`919a2fa` (the same source tree as the original `996a5fa` base). Source, tests, dependency changes and
documentation belong in the feature commit. The reference PNG and ignored local evidence/handoffs
remain outside that commit.

Modified tracked files:

```text
README.md
bun.lock
docs/api-contract.md
docs/assets.md
docs/dependencies.md
docs/frontend-architecture.md
docs/testing.md
package.json
src/app/App.tsx
src/app/pages/AdvancedKitExamples.tsx
src/app/pages/GlassKitDemoPage.tsx
src/app/pages/UiKitDemoPage.tsx
src/shared/hooks/useTheme.ts
src/shared/ui/README.md
src/shared/ui/compositions/KanbanColumn.tsx
src/shared/ui/navigation/FloatingSidebar.tsx
src/shared/ui/navigation/sidebar-types.ts
src/shared/ui/navigation/sidebar-variants.css
src/shared/ui/overlays/Modal.tsx
src/shared/ui/overlays/SidePanel.tsx
src/shared/ui/primitives/Badge.tsx
src/shared/ui/primitives/Button.tsx
src/shared/ui/primitives/Progress.tsx
src/shared/ui/primitives/TaskCard.tsx
src/shared/ui/primitives/icons.tsx
```

New source, documentation and tests:

```text
docs/product/sprint-board.md
src/app/pages/SprintBoardPage.tsx
src/app/styles/sprint-board-interactions.css
src/app/styles/sprint-board.css
src/app/styles/sprint-board-navigation.css
src/features/boards/components/BoardColumns.tsx
src/features/boards/components/BoardDragProvider.tsx
src/features/boards/components/BoardDragTargets.tsx
src/features/boards/components/ListNameModal.tsx
src/features/boards/components/SprintBoardHeader.tsx
src/features/boards/components/SprintBoardNavigation.tsx
src/features/boards/components/SprintSummary.tsx
src/features/boards/components/SprintTaskCard.tsx
src/features/boards/components/SprintBoardMobileNavigation.tsx
src/features/boards/components/sprint-task-card.css
src/features/boards/hooks/useBoardMedia.ts
src/features/boards/hooks/useBoardFilters.ts
src/features/boards/hooks/useBoardFocus.ts
src/features/boards/hooks/board-drag-focus.ts
src/features/boards/hooks/useSprintBoard.test.tsx
src/features/boards/hooks/useSprintBoard.ts
src/features/boards/lib/board-copy.ts
src/features/boards/lib/board-order.test.ts
src/features/boards/lib/board-order.ts
src/features/boards/lib/sprint-board-fixture.ts
src/features/boards/types/board-types.ts
src/features/tasks/components/CreateTaskModal.test.tsx
src/features/tasks/components/CreateTaskModal.tsx
src/features/tasks/components/TaskActivity.tsx
src/features/tasks/components/TaskCreateFields.tsx
src/features/tasks/components/TaskDescription.test.tsx
src/features/tasks/components/TaskDescription.tsx
src/features/tasks/components/TaskDetailsPanel.tsx
src/features/tasks/components/task-form.css
src/features/tasks/components/card-details/card-details.css
src/features/tasks/lib/task-form.ts
src/features/tasks/public-api.ts
src/features/tasks/types/task-types.ts
src/shared/ui/overlays/SidePanel.test.tsx
src/shared/ui/overlays/side-panel.css
tests/e2e/sprint-board.spec.ts
tests/e2e/sprint-refinement.spec.ts
tests/e2e/sprint-focus.spec.ts
```

Preserved user-supplied untracked reference (not bundled):

```text
Design-references/board-page/sprint board collage.png
```

Empty reservation markers replaced by real feature source:

```text
src/features/boards/components/.gitkeep
src/features/boards/hooks/.gitkeep
src/features/boards/lib/.gitkeep
src/features/boards/types/.gitkeep
src/features/tasks/components/.gitkeep
src/features/tasks/lib/.gitkeep
src/features/tasks/types/.gitkeep
```

## Current API integration (2026-11-21)

The local-only scope above describes explicit `?mode=demo`. Authenticated `/boards/:id` and
`/sprint-board?board=<id>` load API-backed Kanban, with an owned-board chooser at `/sprint-board`.
Existing authorized presentation is reused; this does not establish approved clickable Figma evidence.
Task CRUD/movement/duplicate forms, labels, checklists and comments use documented endpoints.

Completion/reopening is an explicit card action independent of lists, labels and timestamps. Moving
or renaming lists does not complete/reopen cards. Management is based on real owner identity or
server dashboard access, never task assignment. The maintainer explicitly approved ordinary-member
checklist toggling on 2026-11-21 in this session. Members can toggle item completion and comment;
checklist content/estimates, task completion and task/list writes remain management actions.
This resolves the affected FS/API permission conflict without editing AGENTS.md.

Create, edit and card details read the board roster even when no cards match. Management can
apply roster members using the documented account IDs. Existing assignments remain visible and an
explicit empty assignment array clears them. Duplicates exclude assignments, checklists, comments
and completion history. My Work uses server assignments alongside the current sprint and board filters.

Home navigates to /home; identity/profile/logout reuse the existing app session and profile flow.
On mobile, the bottom bar places More and Sprint Board before the center create button, followed by
Retrospective and Burndown. The links carry the selected sprint, language and theme parameters.
More opens the workspace drawer with the sprint picker and page links, plus Activity Logs for users
with board management access.
Server denials preserve drafts and saved state. English/Persian, RTL and responsive presentation
remain part of affected browser verification. See [contract](../api-contract.md),
[gaps](../api-gaps.md), [coverage](../api-coverage.md) and [testing](../testing.md).

## Reference layout and date controls — 2026-11-21

The user supplied the updated Sprint Board collage in this conversation and requested alignment of
**the whole board and task dialogs**, explicitly retaining **the glass look and existing themes**.
The screenshot is the visual reference for this correction; no clickable Figma file/revision or new
Figma approval is claimed. A private source copy is retained under `.local/references/`.

Desktop navigation is 208 px (192 px on tablet), and columns retain a 160 px minimum before
local horizontal scrolling. Mobile keeps its single-list layout and touch targets. The four
metric rows retain their data sources and theme styles.

Create and edit use the shared glass form, compact fields and roster popovers. The card modal
uses the same board roster and the shared date grid. The card date picker uses the Persian calendar
in Persian, and accepts a time in the displayed offset. A rejected save keeps the date and time
draft with an error. A confirmed save closes the picker and updates the deadline alone.

API labels, optional estimates, title limits and post-creation checklist behavior follow the current
contract. Stylized screenshot text such as AI refinement, 60-character limits or required estimates
is not an additional product requirement. See the current verification in [testing](../testing.md).
