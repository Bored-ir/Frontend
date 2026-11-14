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
