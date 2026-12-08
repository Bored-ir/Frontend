# KarBoard directories — task reference and acceptance

The user supplied the six-panel screenshot as the design reference for this implementation and
`KarBoard API (1).yaml` as the integration authority. This task authorization supplies the visual
reference; it is not a claim that a separate Figma/rubric approval has been obtained.

Implemented screens: workspace directory (grid/list, search, recently created/most boards), My Boards
(grouped by response workspace groups, search, all/manageable), Starred Boards (grouped cards,
no-favorites and no-matching-search states), workspace overview and Create Board dialog. Home keeps
its glass presentation and uses API profile/counts/recents plus working navigation and persistent
workspace creation. The shared shell includes mobile navigation, workspace selection, profile,
logout and consistent theme/language. Board navigation opens actual numeric IDs on `/boards/:id`.

Assumptions/adaptations where the low-resolution reference is unclear:

- Supporting English/Persian copy describes the current API capability, rather than attempting to
  transcribe unreadable screenshot text. Existing palette, spacing, typography and controls are used.
- Dashboard summary tiles are total cards, completed cards, weighted completion and accessible board
  count. They do not invent overdue tasks, point history, members or average-percentage metrics.
- Activity means a bounded recent sample from each accessible board, not a complete workspace log.
- Category is optional free text; sprint duration is an advanced field with a 14-day default.
- Counts appear as actual numbers, without invented member avatars. No unimplemented management
  menus are offered. Backend ownership rejection remains authoritative when creating a board.
- The registry keeps IDs 1–16. Frontend visual choices for 17–20 are Heart, Briefcase, Shield and Star.
  The API does not define those visual meanings. Unknown read IDs retain their number and fall back
  to a folder glyph. The picker sends only integer 1–20.
- Stars use device storage when available and fall back to session memory. Backend favorites are absent.
- With zero cards, counts are zero and weighted completion says “No cards”. Failed/missing responses
  produce unavailable totals. Archived boards remain visible and labeled where the API supplies state.
- Numeric board destinations (`/boards/:id`) open the existing API-backed Kanban view directly,
  including links from home, directories, workspace overviews and board creation. Unauthenticated
  visits retain the board URL through login. `/boards` and `/boards/starred` remain directories.

Review at approximately 390, 768 and 1440px in light/dark and Persian RTL, including native modal
focus/Escape/return, keyboard icon selection and history/query navigation. Mocked browser results
and remaining integration prerequisites are recorded in [testing](../testing.md).
