// Synthetic data used exclusively by tests; never a runtime API fallback.
export const instant = '2026-11-14T10:00:00Z';
export const workspaceList = {
  id: 10,
  name: 'University Projects',
  description: 'A place for coursework and ideas.',
  icon_id: 4,
  board_count: 2,
  created_at: instant,
};
export const workspaceDetail = {
  id: 10,
  name: workspaceList.name,
  description: workspaceList.description,
  icon_id: 4,
  created_at: instant,
  updated_at: instant,
  is_archived: false,
};
export const dashboardBoard = {
  id: 21,
  name: 'Software Engineering',
  description: 'Build a better campus experience.',
  icon_id: 8,
  updated_at: instant,
  current_sprint_number: 3,
  access_label: 'manageable' as const,
  total_people_count: 6,
  other_people_count: 5,
};
export const secondBoard = {
  ...dashboardBoard,
  id: 22,
  name: 'Database Systems',
  icon_id: 3,
  access_label: 'view_only' as const,
  total_people_count: 2,
  other_people_count: 1,
};
export const dashboard = {
  total_board_count: 2,
  workspaces: [
    { workspace_name: workspaceList.name, board_count: 2, boards: [dashboardBoard, secondBoard] },
  ],
};
export const boardDetail = {
  id: 21,
  workspace_id: 10,
  name: dashboardBoard.name,
  description: dashboardBoard.description,
  owner: 1,
  current_sprint_number: 3,
  sprint_started_at: instant,
  sprint_duration_days: 14,
  category: '',
  icon_id: 8,
  created_at: instant,
  updated_at: instant,
  is_archived: false,
};
export const sidebarBoard = { ...boardDetail, workspace: 10, is_active: true, favorite_by: [99] };
export const status = {
  board_id: 21,
  board_name: boardDetail.name,
  board_category: null,
  sprint_number: 3,
  board_progress: { total_cards: 10, completed_cards: 6, percentage: 60 },
  sprint_progress: { total_cards: 4, completed_cards: 2, percentage: 50 },
};
export const activity = {
  id: 1,
  board_id: 21,
  actor_id: 1,
  actor_display_name: 'Test Member',
  action: 'card_created',
  description: 'Created a card',
  created_at: instant,
};
export const profile = {
  display_name: 'Test Member',
  user_display_name: 'Test Member',
  user_phone_number: '09120000000',
  member_since: instant,
  avatar: null,
  bio: '',
  skills: '',
  resume: null,
  theme: 'theme_1',
  theme_mode: 'light',
};
export const recents = {
  recent_workspaces: [{ ...workspaceDetail, visited_at: instant }],
  recent_boards: [{ ...boardDetail, visited_at: instant }],
};
