export type HomeDestination =
  | { type: 'workspaces' }
  | { type: 'boards' }
  | { type: 'starred-boards' }
  | { type: 'workspace'; workspaceId: number }
  | { type: 'board'; boardId: number; workspaceId: number };

export type HomeAction = (destination: HomeDestination) => void;

export type Workspace = {
  id: number;
  name: string;
  iconId: number;
  boardCount?: number | undefined;
  lastVisitedAt: string;
};

export type Board = {
  id: number;
  name: string;
  iconId: number;
  workspaceId: number;
  workspaceName: string | undefined;
  isArchived?: boolean;
  starred: boolean;
  lastVisitedAt: string;
};

export type HomeData = {
  userName: string;
  workspaceCount: number;
  boardCount: number;
  workspaces: Workspace[];
  boards: Board[];
};
