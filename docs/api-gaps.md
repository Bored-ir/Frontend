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
- `/boards/:id` now opens the existing API-backed Sprint Board directly. It shares the board
  adapters and their documented write/capability limitations with `/sprint-board?board=<id>`.
- JWT authentication is memory-only, including refresh tokens; reload/new tabs require login. The
  existing Remember me control does not change that policy. Server logout failure clears the local
  session and displays that server revocation could not be confirmed.
- Product browser coverage uses deterministic mocked APIs. No authorized live test credentials or
  isolated backend environment were supplied. Real ownership, revocation, integration and concurrency
  behavior remain unverified. No live data was created.
- Date-time display uses the browser timezone with English/Persian locale; a server-defined project
  timezone has not been added to this contract. Workspace metrics use card counts, not story points.

# Sprint Board integration gaps — latest YAML review (2026-11-21)

The supplied KarBoard API (3).yaml supersedes the earlier missing-task-API inventory. Task CRUD,
movement, independent completion/reopening, label reads, checklists, comments and the roster have
implemented frontend consumers. The transport uses the existing memory JWT/login/refresh/logout
flow. No backend work or live writes occurred.

| Gap                                | Current behavior / required decision                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| member_id versus user ID           | Roster schema exists, but no explicit mapping to assignee_ids user identities is documented. Full roster loads independently in create/edit/details; adding/replacing assignees is gated. Existing multiple assignees stay visible; unrelated PATCH omits them; [] clears. API owner must document the mapping or expose user_id. Maintainer accepted this gate on 2026-11-21. |
| Embedded checklist nullability     | Card.checklist schema references a non-null object while checklist-read prose documents null when absent. Frontend accepts null and validates objects. Backend should reconcile the descriptions/schema.                                                                                                                                                                       |
| Comment DELETE description         | YAML copies PATCH prose/200 response. Frontend sends bodyless DELETE, consumes no response fields and honors non-success. Backend should document canonical deletion status/body.                                                                                                                                                                                              |
| Reminder preference ranges         | Prose and schema ranges differ. No reminder UI added; clarify before follow-up.                                                                                                                                                                                                                                                                                                |
| Concurrent order writes            | Frontend sends a single entity position, waits for canonical response/refetch and never guesses sibling rewrites. Live concurrent/denied ordering remains unverified.                                                                                                                                                                                                          |
| Live integration                   | No authorized isolated test environment/session supplied. Browser flows are mocked; real permission changes, completion timestamps, ordering, revocation and server persistence remain unverified.                                                                                                                                                                             |
| Cookie/CSRF and production serving | Current integration uses JWT. Credential-compatible Fetch does not establish a cookie session/CSRF contract or production CORS behavior; server-team agreement remains required.                                                                                                                                                                                               |
| Production presentation            | Existing authorized reference UI is reused. Required approved clickable Figma evidence is not created or inferred by this API correction.                                                                                                                                                                                                                                      |

The member checklist permission conflict is resolved for this task: the maintainer explicitly
approved ordinary-member item toggling on 2026-11-21. Content/estimate/checklist management,
task completion and task/list writes remain management-only. No policy file was amended.

Notifications, label CRUD, reminders, archive/sprint reassignment, invitations and settings are
supported by YAML but outside this task's UI scope. My Work, formatted Markdown, burndown and
retrospective integration are separate decisions. Disabled controls do not imply missing schemas.
