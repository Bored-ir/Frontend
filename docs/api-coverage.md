# KarBoard API coverage

Updated 2026-11-21 against supplied **KarBoard API (3).yaml**.
SHA-256: `5f02003f6534083c5fba0f3521786593c5eab4d61a37d976ade2fef216f44863`.

Classifications reflect frontend consumers and the verification performed. Synthetic unit and
browser evidence is in [testing](testing.md). The Burndown and Retrospective rows use
**KarBoard API (6).yaml** and the two focused API guides. Owner smoke indicates an endpoint exercised in a
live board-owner workflow on 2026-12-02. The exact scenarios and remaining role coverage are in
[the API contract](api-contract.md#sprint-retrospective-and-burndown).

Roster reads are connected; adding/replacing assignments remains gated because member_id is not
explicitly mapped to assignee_ids user IDs. Checklist item toggling by members was approved by the
maintainer in this session. Checklist estimates, label CRUD, reminders/notifications, archive/sprint
controls, and invitations/settings were outside the original integration scope.

| Method | Endpoint                                                  | Status                  | Consumer / limit                                                        |
| ------ | --------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| GET    | `/api/accounts/captcha/`                                  | Connected; live pending | Signup/reset captcha                                                    |
| POST   | `/api/accounts/change-password/request-otp/`              | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/accounts/login/`                                    | Connected; live pending | Shared memory JWT login                                                 |
| POST   | `/api/accounts/logout/`                                   | Connected; live pending | Catalog and board signout                                               |
| POST   | `/api/accounts/password/forgot/`                          | Connected; live pending | Password recovery                                                       |
| POST   | `/api/accounts/password/reset/`                           | Connected; live pending | Password recovery                                                       |
| POST   | `/api/accounts/password/verify-otp/`                      | Connected; live pending | Password recovery                                                       |
| GET    | `/api/accounts/profile/`                                  | Connected; live pending | Shared profile query, identity and theme preferences                    |
| PATCH  | `/api/accounts/profile/template/`                         | Connected; live pending | Authenticated header theme family and light/dark controls               |
| PUT    | `/api/accounts/profile/avatar/`                           | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/accounts/profile/avatar/file/`                      | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/accounts/profile/members/{user_id}/`                | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/accounts/profile/members/{user_id}/avatar/`         | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/accounts/profile/members/{user_id}/resume/`         | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PUT    | `/api/accounts/profile/resume/`                           | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/accounts/profile/resume/file/`                      | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/accounts/profile/update/`                           | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/accounts/refresh/`                                  | Connected; live pending | Protected request refresh                                               |
| POST   | `/api/accounts/register/`                                 | Connected; live pending | Signup                                                                  |
| POST   | `/api/accounts/send-otp/`                                 | Connected; live pending | Signup OTP                                                              |
| GET    | `/api/boards/`                                            | Connected; live pending | Owned-board chooser                                                     |
| GET    | `/api/boards/{board_id}/`                                 | Connected; live pending | Board/catalog metadata                                                  |
| GET    | `/api/boards/{board_id}/activities/`                      | Connected; live pending | Workspace overview recent sample                                        |
| GET    | `/api/boards/{board_id}/card-labels/`                     | Connected; live pending | Task create/edit label choices                                          |
| POST   | `/api/boards/{board_id}/card-labels/`                     | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/boards/{board_id}/card-labels/{label_id}/`          | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| DELETE | `/api/boards/{board_id}/card-labels/{label_id}/`          | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/{board_id}/cards/`                           | Connected; live pending | Archive Items lists archived cards (`is_archived`)                      |
| POST   | `/api/boards/{board_id}/cards/`                           | Connected; live pending | Task create/duplicate form; assignment additions gated                  |
| DELETE | `/api/boards/{board_id}/delete/`                          | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/{board_id}/filters/`                         | Connected; live pending | Board server filter choices                                             |
| POST   | `/api/boards/{board_id}/invitations/`                     | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/boards/{board_id}/invite-link/`                     | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/{board_id}/lists/`                           | Connected; live pending | Kanban/search/filters                                                   |
| POST   | `/api/boards/{board_id}/lists/`                           | Connected; live pending | List create                                                             |
| PUT    | `/api/boards/{board_id}/lists/{list_id}/`                 | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/boards/{board_id}/lists/{list_id}/`                 | Connected; live pending | List rename/position                                                    |
| DELETE | `/api/boards/{board_id}/lists/{list_id}/`                 | Connected; live pending | Confirmed cascading list deletion                                       |
| GET    | `/api/boards/{board_id}/members/`                         | Connected; live pending | Complete roster; member_id/user identity mapping unresolved             |
| DELETE | `/api/boards/{board_id}/members/{member_id}/`             | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/boards/{board_id}/members/{member_id}/role/`        | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| DELETE | `/api/boards/{board_id}/members/leave/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/{board_id}/status/`                          | Connected; live pending | Server progress/capacity/timing                                         |
| PATCH  | `/api/boards/{board_id}/update/`                          | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/cards/{card_id}/`                            | Connected; live pending | Task detail and embedded `checklists` array                             |
| PUT    | `/api/boards/cards/{card_id}/`                            | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/boards/cards/{card_id}/`                            | Connected; live pending | Task edit/move/complete/reopen; assignment [] clear; additions gated    |
| DELETE | `/api/boards/cards/{card_id}/`                            | Connected; live pending | Confirmed task deletion                                                 |
| GET    | `/api/boards/cards/{card_id}/checklists/`                 | Connected; live pending | List checklists on a card                                               |
| POST   | `/api/boards/cards/{card_id}/checklists/`                 | Connected; live pending | Checklist create (multi-checklist)                                      |
| GET    | `/api/boards/cards/{card_id}/comments/`                   | Connected; live pending | Task comments                                                           |
| POST   | `/api/boards/cards/{card_id}/comments/`                   | Connected; live pending | Member/admin comment creation                                           |
| GET    | `/api/boards/cards/{card_id}/reminder/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PUT    | `/api/boards/cards/{card_id}/reminder/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| DELETE | `/api/boards/cards/{card_id}/reminder/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/checklist-items/{item_id}/`                  | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PATCH  | `/api/boards/checklist-items/{item_id}/`                  | Connected; live pending | Member is_completed toggle; admin content edit                          |
| DELETE | `/api/boards/checklist-items/{item_id}/`                  | Connected; live pending | Admin item deletion                                                     |
| PATCH  | `/api/boards/checklists/{checklist_id}/`                  | Connected; live pending | Admin checklist rename                                                  |
| DELETE | `/api/boards/checklists/{checklist_id}/`                  | Connected; live pending | Admin checklist deletion                                                |
| GET    | `/api/boards/checklists/{checklist_id}/items/`            | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/boards/checklists/{checklist_id}/items/`            | Connected; live pending | Admin item creation                                                     |
| PATCH  | `/api/boards/comments/{comment_id}/`                      | Connected; live pending | Author edit/admin moderation                                            |
| DELETE | `/api/boards/comments/{comment_id}/`                      | Connected; live pending | Author/admin deletion; copied response description flagged              |
| POST   | `/api/boards/create/`                                     | Connected; live pending | Catalog board creation                                                  |
| GET    | `/api/boards/dashboard/`                                  | Connected; live pending | Accessible board directory and management capability                    |
| POST   | `/api/boards/invitations/{invitation_id}/accept/`         | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/boards/invitations/{invitation_id}/reject/`         | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/boards/invite-links/{token}/accept/`                | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/notification-preferences/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| PUT    | `/api/boards/notification-preferences/`                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/notifications/`                              | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| POST   | `/api/boards/notifications/{notification_id}/read/`       | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/recent/`                                     | Connected; live pending | Home recents                                                            |
| GET    | `/api/boards/workspaces/`                                 | Connected; live pending | Workspace directory                                                     |
| POST   | `/api/boards/workspaces/`                                 | Connected; live pending | Workspace creation                                                      |
| GET    | `/api/boards/workspaces/{workspace_id}/`                  | Connected; live pending | Workspace detail/board sidebar                                          |
| PATCH  | `/api/boards/workspaces/{workspace_id}/`                  | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| DELETE | `/api/boards/workspaces/{workspace_id}/`                  | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/boards/workspaces/{workspace_id}/sidebar/`          | Connected; live pending | Workspace board directory                                               |
| GET    | `/api/burndown/boards/{board_id}/`                        | Connected; owner smoke  | Sprint snapshot and filtered contribution log                           |
| POST   | `/api/burndown/boards/{board_id}/`                        | Connected; owner smoke  | Current account report upsert with sprint query                         |
| PATCH  | `/api/burndown/boards/{board_id}/access/`                 | Connected; owner smoke  | Per-sprint access settings                                              |
| GET    | `/api/burndown/boards/{board_id}/export.csv`              | Connected; owner smoke  | Filtered authenticated CSV download                                     |
| GET    | `/api/health/`                                            | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/health/celery/`                                     | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/health/database/`                                   | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/health/django/`                                     | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/health/redis/`                                      | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
| GET    | `/api/retrospectives/{retrospective_id}/`                 | Connected; owner smoke  | Selected retrospective and viewer-specific entries                      |
| PATCH  | `/api/retrospectives/{retrospective_id}/`                 | Connected; owner smoke  | Settings, publication, lock and manager assignment                      |
| DELETE | `/api/retrospectives/{retrospective_id}/`                 | Connected; owner smoke  | Confirmed cascading retrospective deletion                              |
| POST   | `/api/retrospectives/{retrospective_id}/lists/`           | Connected; owner smoke  | List creation with initial entry                                        |
| PATCH  | `/api/retrospectives/{retrospective_id}/lists/{list_id}/` | Connected; owner smoke  | Rename a list                                                           |
| DELETE | `/api/retrospectives/{retrospective_id}/lists/{list_id}/` | Connected; live pending | Confirmed cascading list deletion                                       |
| GET    | `/api/retrospectives/boards/{board_id}/`                  | Connected; owner smoke  | Board-scoped sprint discovery                                           |
| POST   | `/api/retrospectives/boards/{board_id}/`                  | Connected; owner smoke  | Create a retrospective for the selected sprint                          |
| DELETE | `/api/retrospectives/entries/{entry_id}/`                 | Connected; live pending | Confirmed author deletion                                               |
| POST   | `/api/retrospectives/entries/{entry_id}/reaction/`        | Connected; owner smoke  | Add or replace viewer reaction                                          |
| DELETE | `/api/retrospectives/entries/{entry_id}/reaction/`        | Connected; live pending | Remove viewer reaction                                                  |
| POST   | `/api/retrospectives/entries/{entry_id}/review/`          | Connected; owner smoke  | Accept, reject and set accepted-entry visibility                        |
| POST   | `/api/retrospectives/lists/{list_id}/entries/`            | Connected; owner smoke  | Add named or anonymous comment                                          |
| POST   | `/api/retrospectives/lists/{list_id}/entries/reorder/`    | Connected; owner smoke  | Reorder viewer-permitted entries                                        |
| POST   | `/api/token/verify/`                                      | Documented; unused      | No connected consumer in this worktree; outside this integration scope. |
