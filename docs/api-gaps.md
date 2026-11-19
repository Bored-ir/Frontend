# Directory integration gaps

- The supplied YAML has no favorites persistence endpoint. Stars are explicitly local device
  preferences, or session-only when reliable numeric JWT identity/storage is unavailable.
- Dashboard groups lack workspace IDs; names are not unique identifiers. Group headers cannot
  provide workspace navigation. ID-bearing workspace responses drive actual workspace links.
- WorkspaceList exposes no ownership/capability field. Board creation requires workspace ownership;
  the form explains this and preserves input on a backend rejection. No edit/delete/archive
  capabilities are inferred from visibility or manageable board access.
- WorkspaceDetail has no aggregate metrics or activity feed. The overview aggregates available board
  status responses and samples five recent events per accessible board, with explicit partial states.
  Server aggregation/pagination would reduce requests for very large workspaces; current concurrency
  is bounded at four and no directory row fans out into board requests.
- There is no full board screen on `feature/home-page`. `/boards/:id` is an intentional API-backed
  landing page with actual details and workspace navigation. Full Kanban work is separate.
- JWT authentication is memory-only, including refresh tokens; reload/new tabs require login. The
  existing Remember me control does not change that policy. Server logout failure clears the local
  session and displays that server revocation could not be confirmed.
- Product browser coverage uses deterministic mocked APIs. No authorized live test credentials or
  isolated backend environment were supplied. Real ownership, revocation, integration and concurrency
  behavior remain unverified. No live data was created.
- Date-time display uses the browser timezone with English/Persian locale; a server-defined project
  timezone has not been added to this contract. Workspace metrics use card counts, not story points.

# Backend integration gaps

## Card Details API (reconciled 2026-11-19)

Live OpenAPI at https://api.karboard.fpna.ir/api/docs/ and `/api/schema/` now expose card CRUD,
checklists, comments, board labels, and board members. Sprint Board API mode wires those endpoints
through `card-api.ts` / `useSprintBoard` / `useCardDetails`. Auth remains `POST /api/accounts/login/`
(`accounts_login_create`) with in-memory JWT.

### Available (wired)

| Feature | Endpoints |
| --- | --- |
| Login / session | `POST /api/accounts/login/`, refresh, logout |
| Board lists / cards read | `GET /api/boards/{id}/lists/` |
| Card create / patch / delete | `/api/boards/{id}/cards/`, `/api/boards/cards/{id}/` |
| Assignees + labels on card | `assignee_ids`, `label_ids` on create/patch |
| Due date, description, priority, story points, completion | card PATCH fields |
| Checklists + items | `/api/boards/cards/{id}/checklist/`, `/api/boards/checklists/…`, checklist items |
| Comments | card comments list/create; comment patch/delete |
| Board labels CRUD (name only) | `/api/boards/{id}/labels/` |
| Board members roster | `GET /api/boards/{id}/members/` |

### Missing from live OpenAPI (demo-only UI)

| Frontend feature | Gap |
| --- | --- |
| Card attachments / file upload | No attachment create/list/delete endpoints |
| Card cover image | No cover field or attachment binding |
| Card start date | Only `due_date` on card schema |
| Label colors | Label DTO has name only; no color field |
| Activity / audit feed | Comments only; no activity events endpoint |
| Mentions, watch, notifications on card | Out of product scope / incomplete contracts |
| My Work identity filter | No reliable current-user id for board filter in API mode |

API mode hides attachments, cover, start date, and label-color controls. Demo mode
(`/sprint-board?mode=demo`) keeps the local prototype for those surfaces.
