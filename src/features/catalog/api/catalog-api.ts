import { z } from 'zod/mini';
import { apiRequest, type HttpRequestOptions } from '../../../shared/api/http';
import {
  workspaceListSchema,
  workspaceDetailSchema,
  dashboardSchema,
  sidebarBoardSchema,
  boardSchema,
  statusSchema,
  activityPageSchema,
  entityId,
  workspaceCreateSchema,
  boardCreateSchema,
  type CreateWorkspacePayload,
  type CreateBoardPayload,
  type WorkspaceListDto,
  type WorkspaceDetailDto,
  type DashboardItemDto,
  type SidebarBoardDto,
  type BoardDto,
} from './catalog-schemas';

export class ContractError extends Error {
  constructor() {
    super(
      'The server response does not match the API contract. Please try again or contact the team.',
    );
    this.name = 'ContractError';
  }
}
export async function validatedRequest<T>(
  schema: z.ZodMiniType<T>,
  path: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const parsed = schema.safeParse(await apiRequest(path, { ...options, auth: 'protected' }));
  if (!parsed.success) throw new ContractError();
  return parsed.data;
}
export type Workspace = {
  id: number;
  name: string;
  description: string;
  iconId: number;
  boardCount?: number;
  createdAt: string;
  isArchived?: boolean;
};
export function mapWorkspace(dto: WorkspaceListDto | WorkspaceDetailDto): Workspace {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    iconId: dto.icon_id,
    createdAt: dto.created_at,
    ...('board_count' in dto ? { boardCount: dto.board_count } : { isArchived: dto.is_archived }),
  };
}
export type BoardSummary = {
  id: number;
  name: string;
  description: string | undefined;
  iconId: number | undefined;
  workspaceId?: number;
  currentSprint: number | undefined;
  updatedAt: string;
  isArchived?: boolean;
  accessLabel?: 'manageable' | 'view_only';
  peopleCount?: number;
};
export function mapDashboardBoard(dto: DashboardItemDto): BoardSummary {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    iconId: dto.icon_id,
    currentSprint: dto.current_sprint_number,
    updatedAt: dto.updated_at,
    accessLabel: dto.access_label,
    peopleCount: dto.total_people_count,
  };
}
export function mapSidebarBoard(dto: SidebarBoardDto): BoardSummary {
  return {
    id: dto.id,
    workspaceId: dto.workspace,
    name: dto.name,
    description: dto.description,
    iconId: dto.icon_id,
    currentSprint: dto.current_sprint_number,
    updatedAt: dto.updated_at,
    ...(dto.is_archived !== undefined ? { isArchived: dto.is_archived } : {}),
  };
}
export function mapBoard(dto: BoardDto): BoardSummary {
  return {
    id: dto.id,
    workspaceId: dto.workspace_id,
    name: dto.name,
    description: dto.description,
    iconId: dto.icon_id,
    currentSprint: dto.current_sprint_number,
    updatedAt: dto.updated_at,
    isArchived: dto.is_archived,
  };
}
async function loadActivityPage(
  id: number,
  pagination: { limit: number; offset: number },
  signal: AbortSignal,
) {
  const dto = await validatedRequest(
    activityPageSchema,
    `/api/boards/${entityId.parse(id)}/activities/`,
    {
      query: pagination,
      signal,
    },
  );
  if (dto.offset !== pagination.offset || dto.results.some((item) => item.board_id !== id))
    throw new ContractError();
  return dto;
}

export const catalogApi = {
  async workspaces(search = '', sort: 'recent' | 'most_board' = 'recent', signal?: AbortSignal) {
    return (
      await validatedRequest(z.array(workspaceListSchema), '/api/boards/workspaces/', {
        query: { search, sort },
        ...(signal ? { signal } : {}),
      })
    ).map(mapWorkspace);
  },
  async workspace(id: number, signal: AbortSignal) {
    const dto = await validatedRequest(workspaceDetailSchema, `/api/boards/workspaces/${id}/`, {
      signal,
    });
    if (dto.id !== id) throw new ContractError();
    return mapWorkspace(dto);
  },
  async dashboard(search = '', access: 'all' | 'manageable' = 'all', signal?: AbortSignal) {
    const dto = await validatedRequest(dashboardSchema, '/api/boards/dashboard/', {
      query: { search, access },
      ...(signal ? { signal } : {}),
    });
    return {
      totalBoardCount: dto.total_board_count,
      groups: dto.workspaces.map((group) => ({
        name: group.workspace_name,
        boardCount: group.board_count,
        boards: group.boards.map(mapDashboardBoard),
      })),
    };
  },
  async workspaceBoards(id: number, signal: AbortSignal) {
    const dtos = await validatedRequest(
      z.array(sidebarBoardSchema),
      `/api/boards/workspaces/${id}/sidebar/`,
      { signal },
    );
    if (dtos.some((board) => board.workspace !== id)) throw new ContractError();
    return dtos.map(mapSidebarBoard);
  },
  async board(id: number, signal: AbortSignal) {
    const dto = await validatedRequest(boardSchema, `/api/boards/${id}/`, { signal });
    if (dto.id !== id) throw new ContractError();
    return mapBoard(dto);
  },
  async status(id: number, signal: AbortSignal) {
    const dto = await validatedRequest(statusSchema, `/api/boards/${id}/status/`, { signal });
    if (dto.board_id !== id) throw new ContractError();
    return dto;
  },
  activityPage: loadActivityPage,
  async activities(id: number, signal: AbortSignal) {
    return (await loadActivityPage(id, { limit: 5, offset: 0 }, signal)).results;
  },
  async createWorkspace(input: CreateWorkspacePayload) {
    return mapWorkspace(
      await validatedRequest(workspaceDetailSchema, '/api/boards/workspaces/', {
        method: 'POST',
        body: workspaceCreateSchema.parse(input),
      }),
    );
  },
  async createBoard(input: CreateBoardPayload) {
    return mapBoard(
      await validatedRequest(boardSchema, '/api/boards/create/', {
        method: 'POST',
        body: boardCreateSchema.parse(input),
      }),
    );
  },
};
