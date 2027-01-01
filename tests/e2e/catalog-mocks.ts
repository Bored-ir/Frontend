import { expect, type Page } from '@playwright/test';
import {
  boardDetail,
  dashboardBoard,
  profile,
  secondBoard,
  workspaceDetail,
  workspaceList,
  instant,
  status,
  activity,
} from '../fixtures/catalog';
import {
  boardCreateSchema,
  workspaceCreateSchema,
} from '../../src/features/catalog/api/catalog-schemas';
import {
  testFilterOptions,
  testMembers,
  testKanban,
  testStatus,
} from '../../src/features/boards/api/board-test-fixtures';
import {
  isProfileTheme,
  isTheme,
  type ProfileTheme,
  type Theme,
} from '../../src/shared/config/theme';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Synthetic JWT-shaped value for deterministic browser tests. No live credentials are used.
export async function installCatalogMocks(page: Page, accountId = 1) {
  const claims = btoa(JSON.stringify({ user_id: accountId }));
  const cookieAttributes = 'Path=/api/accounts/; HttpOnly; SameSite=Lax';
  let generation = 0;
  let refreshCookie: string | null = null;
  let profilePreferences: { theme: ProfileTheme; theme_mode: Theme } = {
    theme: isProfileTheme(profile.theme) ? profile.theme : 'theme_1',
    theme_mode: isTheme(profile.theme_mode) ? profile.theme_mode : 'light',
  };
  const state = {
    workspaces: [workspaceList],
    boards: [boardDetail, { ...boardDetail, id: 22, name: secondBoard.name, icon_id: 3 }],
    rejectWorkspace: false,
    rejectBoard: false,
    nextWorkspace: 11,
    nextBoard: 23,
    requests: [] as string[],
    writes: [] as Array<{ path: string; body: unknown }>,
    statusFailures: [] as number[],
    activityFailures: [] as number[],
    access: '',
  };
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    state.requests.push(path);
    const respond = (value: unknown, code = 200) =>
      route.fulfill({ status: code, contentType: 'application/json', body: JSON.stringify(value) });
    const issueSession = (body: { message?: string } = {}) => {
      generation += 1;
      state.access = `synthetic.${claims}.access-${generation}`;
      refreshCookie = `refresh=synthetic-cookie-${generation}`;
      return route.fulfill({
        json: { ...body, access: state.access },
        headers: { 'Set-Cookie': `${refreshCookie}; ${cookieAttributes}` },
      });
    };
    if (path === '/api/accounts/login/') return issueSession({ message: 'Welcome' });
    if (path === '/api/accounts/refresh/' || path === '/api/accounts/logout/') {
      expect(request.method()).toBe('POST');
      expect(request.postData()).toBeNull();
      expect(request.headers().authorization).toBeUndefined();
      expect(request.headers()['content-type']).toBeUndefined();
      if (path === '/api/accounts/refresh/') {
        const cookies = (await request.headerValue('cookie'))?.split('; ');
        return refreshCookie && cookies?.includes(refreshCookie)
          ? issueSession()
          : respond({ detail: 'Refresh cookie is missing or invalid.' }, 401);
      }
      refreshCookie = null;
      state.access = '';
      return route.fulfill({
        json: { message: 'Logged out' },
        headers: { 'Set-Cookie': `refresh=; ${cookieAttributes}; Max-Age=0` },
      });
    }
    if (path === '/api/accounts/captcha/')
      return respond({
        provider: 'local',
        captcha_key: 'test-key',
        captcha_image: '/captcha/test.svg',
      });
    expect(request.headers().authorization).toBe(`Bearer ${state.access}`);
    if (path === '/api/boards/notifications/') return respond([]);
    if (path === '/api/accounts/profile/') return respond({ ...profile, ...profilePreferences });
    // Shared member avatars are optional; the contract's 404 means "no image", so the roster keeps
    // the deterministic initials/roster-color fallback instead of a real photo.
    if (/^\/api\/accounts\/profile\/members\/\d+\/avatar\/$/.test(path))
      return respond({ detail: 'Avatar not found.' }, 404);
    if (path === '/api/accounts/profile/template/' && request.method() === 'PATCH') {
      const body: unknown = request.postDataJSON();
      if (!isRecord(body) || !isProfileTheme(body.theme) || !isTheme(body.theme_mode))
        return respond({ detail: 'Invalid theme preference.' }, 400);
      profilePreferences = {
        theme: body.theme,
        theme_mode: body.theme_mode,
      };
      state.writes.push({ path, body });
      return respond(profilePreferences);
    }
    if (request.method() === 'POST') {
      const body: unknown = request.postDataJSON();
      state.writes.push({ path, body });
      if (path === '/api/boards/workspaces/') {
        const data = workspaceCreateSchema.parse(body);
        if (state.rejectWorkspace) return respond({ name: ['This name is already in use.'] }, 400);
        const created = {
          ...workspaceDetail,
          ...data,
          description: data.description ?? '',
          id: state.nextWorkspace++,
        };
        state.workspaces.push({ ...created, board_count: 0 });
        return respond(created, 201);
      }
      if (path === '/api/boards/create/') {
        const data = boardCreateSchema.parse(body);
        if (state.rejectBoard)
          return respond({ detail: 'Only the workspace owner can create boards.' }, 403);
        const created = {
          ...boardDetail,
          ...data,
          description: data.description ?? '',
          category: data.category ?? '',
          id: state.nextBoard++,
          current_sprint_number: 0,
        };
        state.boards.push(created);
        const workspace = state.workspaces.find((item) => item.id === data.workspace_id);
        if (workspace) workspace.board_count += 1;
        return respond(created, 201);
      }
    }
    const needle = (url.searchParams.get('search') ?? '').toLowerCase();
    if (path === '/api/boards/workspaces/') {
      const values = state.workspaces.filter((workspace) =>
        `${workspace.name} ${workspace.description}`.toLowerCase().includes(needle),
      );
      if (url.searchParams.get('sort') === 'most_board')
        values.sort((a, b) => b.board_count - a.board_count);
      return respond(values);
    }
    if (path === '/api/boards/dashboard/') {
      const groups = state.workspaces.map((workspace) => {
        const boards = state.boards
          .filter(
            (board) =>
              board.workspace_id === workspace.id &&
              `${board.name} ${board.description}`.toLowerCase().includes(needle) &&
              (url.searchParams.get('access') !== 'manageable' || board.id !== 22),
          )
          .map((board) => ({
            ...dashboardBoard,
            id: board.id,
            name: board.name,
            description: board.description,
            icon_id: board.icon_id,
            current_sprint_number: board.current_sprint_number,
            access_label: board.id === 22 ? 'view_only' : 'manageable',
          }));
        return { workspace_name: workspace.name, board_count: boards.length, boards };
      });
      return respond({
        total_board_count: groups.reduce((sum, group) => sum + group.board_count, 0),
        workspaces: groups,
      });
    }
    if (path === '/api/boards/recent/')
      return respond({
        recent_workspaces: state.workspaces
          .slice(0, 4)
          .map((workspace) => ({ ...workspace, visited_at: instant })),
        recent_boards: state.boards.slice(0, 5).map((board) => ({ ...board, visited_at: instant })),
      });
    const workspaceMatch = /^\/api\/boards\/workspaces\/(\d+)\/(sidebar\/)?$/.exec(path);
    if (workspaceMatch) {
      const id = Number(workspaceMatch[1]);
      const workspace = state.workspaces.find((item) => item.id === id);
      if (!workspace) return respond({ detail: 'Workspace not found' }, 404);
      if (workspaceMatch[2])
        return respond(
          state.boards
            .filter((board) => board.workspace_id === id)
            .map(({ workspace_id, ...board }) => ({
              ...board,
              workspace: workspace_id,
              is_active: true,
              favorite_by: [],
            })),
        );
      return respond({ ...workspaceDetail, ...workspace });
    }
    const boardMatch =
      /^\/api\/boards\/(\d+)\/(status\/|activities\/|cards\/|lists\/|filters\/|members\/|card-labels\/|my-role\/)?$/.exec(
        path,
      );
    if (boardMatch) {
      const id = Number(boardMatch[1]);
      const board = state.boards.find((item) => item.id === id);
      if (!board) return respond({ detail: 'Board not found' }, 404);
      if (boardMatch[2] === 'card-labels/') return respond([]);
      if (boardMatch[2] === 'my-role/') {
        const canManage = id !== 22;
        return respond({
          board_id: id,
          role: canManage ? 'admin' : 'observer',
          can_manage: canManage,
        });
      }
      if (boardMatch[2] === 'cards/') return respond([]);
      if (boardMatch[2] === 'members/') return respond(testMembers);
      if (boardMatch[2] === 'lists/')
        return respond({
          board: {
            ...testKanban.board,
            id,
            name: board.name,
            current_sprint_number: board.current_sprint_number,
          },
          lists: [],
        });
      if (boardMatch[2] === 'filters/')
        return respond({ ...testFilterOptions, board_id: id, board_name: board.name });
      if (boardMatch[2] === 'status/') {
        if (state.statusFailures.includes(id)) return respond({ detail: 'Statistics denied' }, 403);
        return respond({
          ...testStatus,
          ...status,
          board_id: id,
          board_name: board.name,
          sprint_number: Number(
            url.searchParams.get('sprint_number') ?? board.current_sprint_number,
          ),
          board_progress:
            id === 22
              ? { total_cards: 90, completed_cards: 0, percentage: 0 }
              : status.board_progress,
        });
      }
      if (boardMatch[2] === 'activities/') {
        if (state.activityFailures.includes(id))
          return respond({ detail: 'Activity unavailable' }, 503);
        return respond({
          count: 1,
          limit: Number(url.searchParams.get('limit') ?? 50),
          offset: Number(url.searchParams.get('offset') ?? 0),
          results: [{ ...activity, board_id: id, description: `Created a card in ${board.name}` }],
        });
      }
      return respond(board);
    }
    throw new Error(`Unexpected mocked API request: ${request.method()} ${path}`);
  });
  return state;
}
export async function loginToCatalog(page: Page, destination = '/home', phone = '09120000000') {
  await page.goto(`/login?returnTo=${encodeURIComponent(destination)}`);
  await page.getByLabel('PHONE NUMBER', { exact: true }).fill(phone);
  await page.getByLabel('PASSWORD', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  const isBoard = /^\/boards\/\d+(?:\/(?:retrospective|burndown|logs))?\/?(?:\?|$)/.test(
    destination,
  );
  await expect(page).toHaveURL((actual) => {
    const expected = new URL(destination, actual.origin);
    if (isBoard && !expected.searchParams.has('sprint')) actual.searchParams.delete('sprint');
    return actual.pathname + actual.search === expected.pathname + expected.search;
  });
}
export async function catalogNavigate(page: Page, label: string) {
  await expect(page.getByRole('main')).toBeVisible();
  const mobile = page.getByRole('button', { name: 'Open navigation', exact: true });
  if (await mobile.isVisible()) {
    await mobile.click();
    await page
      .getByRole('dialog', { name: 'Navigation', exact: true })
      .getByRole('link', { name: label, exact: true })
      .click();
  } else
    await page
      .getByRole('navigation', { name: 'Main navigation', exact: true })
      .getByRole('link', { name: label, exact: true })
      .click();
}
