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

## Reconciled list-save fixes (2026-11-16)

The prior list-save fix is consolidated with the shared login/catalog/Sprint Board session.
Creation sends only `{ name }`; `list_type` is rejected by the frontend request validator.
List responses without semantic type fields use generic styling without inferring completion
from their name or position. Board color is optional, and missing category options disable that
filter rather than treating labels as categories. Failed saves preserve the draft and show the
normalized API error.

Populated-card DTOs and the historical capability inventory below still await the next API
contract. Existing endpoints in a newer schema must be reviewed before treating these entries
as backend omissions. This consolidation does not add task-write or membership integration.

These are contract requests for backend-team review, **not invented endpoints or approved payloads**.
No backend code is changed. Admin/member rules below follow the product policy; server capability
fields, denial semantics and any permitted member exceptions must be agreed before enabling writes.

| Frontend feature                                                    | Required operation / request information                                                                                                                                                               | Expected result                                                                           | Permissions / why existing endpoints cannot serve it                                                                        | Current behavior                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Create task                                                         | Create card in integer board/list; title, description, assignee user ID/null, category string, six-level priority, story_point integer/null, due_date ISO date-time/null, sprint and ordering contract | Complete canonical card, integer ID, timestamps, position                                 | Admin management; list-create explicitly creates only empty lists and rejects cards                                         | Demo creates local cards; API creation disabled                                                  |
| Task title/description/priority/category/assignee/due date/estimate | Partial card update with allowed fields and conflict/version semantics                                                                                                                                 | Canonical updated card/timestamps and field errors                                        | Admin management; list PATCH permits only name/position                                                                     | Demo editable; API read only                                                                     |
| Delete task                                                         | Card deletion with board scope, confirmation and dependent-record semantics                                                                                                                            | Confirmed empty/result response                                                           | Admin management; deleting a whole list would destroy unrelated cards                                                       | No per-card server deletion; any future existing task-delete UI must remain unavailable          |
| Duplicate task                                                      | Agreed create/copy behavior, source ID, destination list, chosen inherited fields; exclusions for comments/history/completion                                                                          | New canonical integer card ID and chosen fields                                           | Admin management; cannot safely duplicate through list endpoint                                                             | Demo opens a prefilled creation form; API duplication disabled                                   |
| Move / reorder cards                                                | Board/card ID, destination list ID, placement/position, concurrency/idempotency contract                                                                                                               | Canonical source/destination order and updated card; completion transitions               | Admin management; list position does not change card membership                                                             | Demo drag, touch, keyboard and menu moves; API handles/actions disabled                          |
| Checklist read/create/update/delete/reorder                         | Card-scoped integer item IDs, text, completion and ordering                                                                                                                                            | Canonical items plus summary counts; authorization/errors                                 | Admin edit permissions need agreement; Kanban returns only string summary fields                                            | Demo checklist; API displays provided summary and no fabricated items                            |
| Comments read/add/edit/delete                                       | Card scope, pagination, integer comment/author IDs, body and edit/version policy                                                                                                                       | Canonical comments with timestamps and author details                                     | Ordinary member commenting per FS; list endpoints cannot persist comments                                                   | Demo comments/drafts; API comments unavailable                                                   |
| Current user / My Work / capabilities                               | Agreed authenticated identity and board/sprint capabilities, auth invalidation lifecycle                                                                                                               | Current user integer ID, safe profile, allowed actions                                    | Cannot identify current user by fixture, assignment, owner ID or member ordering; role alone cannot establish identity      | API My Work disabled, no hardcoded profile; optional host token provider                         |
| Board members / roster / roles / avatars                            | Formal envelope plus types/nullability for prose-only members response; distinction between user ID and member_id                                                                                      | Real membership IDs, display names, avatar safe URL, role values, optional profile values | Must not guess envelope, skills shape, null member_id for owner or role semantics; assignee UserSummary is not a membership | Blocked; API states membership unavailable; actual assignee summaries are displayed              |
| Notifications                                                       | Response envelope, notification fields/types/pagination, read result/errors                                                                                                                            | Canonical notifications/read status                                                       | Swagger says no response body; cannot safely infer empty inbox or mark notifications read                                   | API control reports incomplete contract; demo retains prototype popup                            |
| Task completion/timing                                              | Clarify computed string fields (`is_completed`, counts, is_overdue, timing) versus actual runtime values                                                                                               | Agreed semantic types, reopening/timezone rules                                           | Casting strings to booleans, or guessing empty string means zero, would invent behavior                                     | Schemas follow strings exactly; list_type defines list completion presentation                   |
| List ordering under concurrency                                     | Define what PATCH position does to siblings, ties, accepted position range and stale/concurrent updates                                                                                                | Canonical list positions/order and conflicts                                              | Sequential sibling rewrites are not atomic and could leave partial changes                                                  | Patch only moved list, wait for server, refetch; no optimistic reindexing; live behavior pending |
| Cookie-authenticated mutations                                      | Session/CSRF mechanism and deployment credential/CORS policy                                                                                                                                           | Verified successful/denied cookie writes with agreed CSRF header/token                    | Vite proxy does not establish production auth; guessing a Django cookie/header is unsafe                                    | credentials include preserved; JWT provider supported; cookie write verification pending         |

API mode is the default. `/sprint-board?board=<integer>` consumes real responses and never falls back
to fixtures. `/sprint-board?mode=demo` deliberately enables the in-memory prototype, including task
creation, editing, duplicate forms, checklists, comments and keyboard/pointer movement. Demo mutations
reset on reload. Neither mode claims auth, real-time sync, burndown history or unsupported writes.
