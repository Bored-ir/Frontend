import { runnerImport } from 'vite';
import {
  dashboard,
  boardDetail,
  workspaceList,
  workspaceDetail,
  sidebarBoard,
  profile,
  status,
  activity,
  recents,
} from '../tests/fixtures/catalog.ts';

const {
  module: { testKanban, testMembers, testFilterOptions, testStatus },
} = await runnerImport<typeof import('../src/features/boards/api/board-test-fixtures')>(
  '/src/features/boards/api/board-test-fixtures.ts',
  { configFile: false },
);
const board = { board_id: 21, board_name: boardDetail.name };
export const fixtures = new Map<string, unknown>([
  ['/accounts/refresh/', { access: 'synthetic.' + btoa(JSON.stringify({ user_id: 1 })) + '.test' }],
  ['/accounts/profile/', profile],
  ['/boards/dashboard/', dashboard],
  ['/boards/notifications/', []],
  ['/boards/recent/', recents],
  ['/boards/workspaces/', [workspaceList]],
  ['/boards/workspaces/10/', workspaceDetail],
  ['/boards/workspaces/10/sidebar/', [sidebarBoard]],
  ['/boards/21/', boardDetail],
  ['/boards/21/my-role/', { board_id: 21, role: 'admin', can_manage: true }],
  ['/boards/21/lists/', { ...testKanban, board: { ...testKanban.board, ...boardDetail } }],
  ['/boards/21/filters/', { ...testFilterOptions, ...board }],
  ['/boards/21/members/', testMembers],
  ['/boards/21/card-labels/', []],
  ['/boards/21/status/', { ...testStatus, ...status }],
  ['/boards/21/activities/', { count: 1, limit: 50, offset: 0, results: [activity] }],
]);
