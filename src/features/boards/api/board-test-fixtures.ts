import type {
  BoardDto,
  CardDto,
  BoardListDto,
  KanbanDto,
  BoardStatus,
  BoardMemberDto,
} from './board-schemas';
import { updateListSchema } from './board-schemas';

export const testTime = '2026-11-12T00:15:00+03:30';
export const testBoard: BoardDto = {
  id: 42,
  workspace_id: 7,
  name: 'API board',
  description: 'Server description',
  owner: 9,
  current_sprint_number: 3,
  sprint_duration_days: 14,
  category: 'Product',
  icon_id: 1,
  sprint_started_at: testTime,
  background_image_url: '',
  created_at: testTime,
  updated_at: testTime,
  is_archived: false,
};
export const testCard: CardDto = {
  id: 10001,
  title: 'Server task',
  description: 'Server brief',
  created_by_user: { id: 9, display_name: 'Creator' },
  card_number: 101,
  assignees: [
    { id: 10, display_name: 'Server assignee' },
    { id: 11, display_name: 'Second assignee' },
  ],
  labels: [{ id: 2, name: 'Engineering' }],
  priority: 'high',
  priority_display: 'High',
  story_point: 5,
  sprint_number: 3,
  position: 2,
  due_date: testTime,
  created_at: testTime,
  updated_at: testTime,
  completed_at: null,
  is_completed: false,
  done_label: null,
  checklist_count: 1,
  checklist_items_total: 2,
  checklist_items_completed: 1,
  checklist_progress_percentage: 50,
  task_duration_seconds: null,
  elapsed_seconds: 0,
  time_remaining_seconds: null,
  is_overdue: false,
};
export const testList: BoardListDto = {
  id: 6,
  name: 'In progress',
  description: '',
  position: 1,
  color: '#FFFFFF',
  created_at: testTime,
  updated_at: testTime,
  cards: [testCard],
};
export const testKanban: KanbanDto = {
  board: {
    id: 42,
    name: 'API board',
    category: 'Product',
    icon_id: 1,
    created_at: testTime,
    current_sprint_number: 3,
    sprint_duration_days: 14,
    sprint_capacity: null,
    is_active: true,
  },
  lists: [testList],
};

export function mockBoardListUpdate(lists: BoardListDto[], id: number, input: unknown) {
  const list = lists.find((entry) => entry.id === id);
  if (!list) return { status: 404, json: { detail: 'Board list not found.' } } as const;
  const changes = updateListSchema.safeParse(input);
  if (!changes.success) return { status: 400, json: { detail: 'Invalid list update.' } } as const;
  const { name = list.name, position } = changes.data;
  if (position !== undefined && position >= lists.length)
    return {
      status: 400,
      json: { position: [`Position must be between 0 and ${lists.length - 1}.`] },
    } as const;

  const updated = { ...list, name };
  const ordered = lists
    .map((entry) => (entry.id === id ? updated : entry))
    .sort((a, b) => a.position - b.position || a.id - b.id);
  // The backend checks the stored position before reordering and renumbering the active lists.
  if (position === undefined || position === list.position)
    return { status: 200, json: updated, lists: ordered } as const;

  ordered.splice(ordered.indexOf(updated), 1);
  ordered.splice(position, 0, updated);
  return {
    status: 200,
    json: { ...updated, position },
    lists: ordered.map((entry, index) => ({ ...entry, position: index })),
  } as const;
}
export const testStatus: BoardStatus = {
  board_id: 42,
  board_name: 'API board',
  board_category: 'Product',
  board_created_at: testTime,
  sprint_number: 3,
  sprint_duration_days: 14,
  sprint_start_at: testTime,
  elapsed_seconds: 86400,
  elapsed_days: 1,
  sprint_day: 2,
  remaining_days: 13,
  elapsed_percentage: 7.14,
  is_sprint_overdue: false,
  sprint_progress: { total_cards: 10, completed_cards: 2, percentage: 20 },
  board_progress: { total_cards: 30, completed_cards: 3, percentage: 10 },
  capacity: {
    capacity: null,
    cards_in_sprint: 10,
    remaining_capacity: null,
    over_capacity_by: null,
    percentage: null,
  },
};
export const testFilterOptions = {
  board_id: 42,
  board_name: 'API board',
  board_category: null,
  priorities: [
    { value: 'high', label: 'High' },
    { value: 'low', label: 'Low' },
  ],
  labels: ['Engineering'],
  story_points: [0, 5],
};

export const testWorkspace = {
  id: 7,
  name: 'Server workspace',
  description: '',
  icon_id: 1,
  is_archived: false,
  created_at: testTime,
  updated_at: testTime,
};

export const testMembers: BoardMemberDto[] = [
  {
    member_id: 700,
    display_name: 'Unassigned member',
    avatar: null,
    avatar_color: '#7DD3FC',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'observer',
    role_display: 'Member',
    joined_at: testTime,
  },
  {
    member_id: 701,
    display_name: 'Another roster member',
    avatar: null,
    avatar_color: '#FCA5A5',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'admin',
    role_display: 'Admin',
    joined_at: testTime,
  },
];
