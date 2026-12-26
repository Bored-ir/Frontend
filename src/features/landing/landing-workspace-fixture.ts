import type { BoardSummary, Workspace } from '../catalog/api/catalog-api';
import type { Board, Workspace as HomeWorkspace } from '../home/types/home';

export const landingWorkspaces: Workspace[] = [
  {
    id: 1,
    name: 'Acme Core Engine',
    description: 'Sprint delivery for the core product team.',
    iconId: 1,
    boardCount: 3,
    createdAt: '2026-10-01T09:00:00+03:30',
  },
  {
    id: 2,
    name: 'Campus Labs',
    description: 'Research boards for the university partnership.',
    iconId: 4,
    boardCount: 2,
    createdAt: '2026-09-18T09:00:00+03:30',
  },
  {
    id: 3,
    name: 'Design Studio',
    description: 'Brand, onboarding, and interface reviews.',
    iconId: 7,
    boardCount: 1,
    createdAt: '2026-09-02T09:00:00+03:30',
  },
];

export const landingBoards: BoardSummary[] = [
  {
    id: 11,
    name: 'Sprint 9 Board',
    description: 'Current delivery board for Acme Core Engine.',
    iconId: 2,
    workspaceId: 1,
    currentSprint: 9,
    updatedAt: '2026-11-09T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'manageable',
    peopleCount: 4,
  },
  {
    id: 12,
    name: 'Platform API',
    description: 'Service contracts, auth, and rate limits.',
    iconId: 3,
    workspaceId: 1,
    currentSprint: 8,
    updatedAt: '2026-11-04T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'manageable',
    peopleCount: 3,
  },
  {
    id: 13,
    name: 'Mobile App',
    description: 'Responsive polish and release checks.',
    iconId: 5,
    workspaceId: 1,
    currentSprint: 4,
    updatedAt: '2026-10-28T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'view_only',
    peopleCount: 2,
  },
  {
    id: 21,
    name: 'Field Study',
    description: 'Interview notes and experiment tracking.',
    iconId: 6,
    workspaceId: 2,
    currentSprint: 2,
    updatedAt: '2026-11-01T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'manageable',
    peopleCount: 3,
  },
  {
    id: 22,
    name: 'Lab Ops',
    description: 'Shared equipment and review schedule.',
    iconId: 8,
    workspaceId: 2,
    currentSprint: 1,
    updatedAt: '2026-10-20T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'view_only',
    peopleCount: 2,
  },
  {
    id: 31,
    name: 'Onboarding Flow',
    description: 'First-run screens and empty states.',
    iconId: 9,
    workspaceId: 3,
    currentSprint: 3,
    updatedAt: '2026-11-06T12:00:00+03:30',
    isArchived: false,
    accessLabel: 'manageable',
    peopleCount: 2,
  },
];

export const landingHomeWorkspaces: HomeWorkspace[] = landingWorkspaces.map((workspace) => ({
  id: workspace.id,
  name: workspace.name,
  iconId: workspace.iconId,
  boardCount: workspace.boardCount,
  lastVisitedAt: workspace.createdAt,
}));

export function landingHomeBoards(starredIds: readonly number[]): Board[] {
  return landingBoards.map((board) => ({
    id: board.id,
    name: board.name,
    iconId: board.iconId ?? 1,
    workspaceId: board.workspaceId ?? 1,
    workspaceName: landingWorkspaces.find((workspace) => workspace.id === board.workspaceId)?.name,
    ...(board.isArchived !== undefined ? { isArchived: board.isArchived } : {}),
    starred: starredIds.includes(board.id),
    lastVisitedAt: board.updatedAt,
  }));
}
