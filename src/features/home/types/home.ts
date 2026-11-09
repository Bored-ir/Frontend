export type HomeDestination =
  | { type: 'workspaces' }
  | { type: 'boards' }
  | { type: 'starred-boards' }
  | { type: 'create-workspace'; name: string; description: string; iconId: number }
  | { type: 'workspace'; workspaceId: string }
  | { type: 'board'; boardId: string; workspaceId: string }
  | { type: 'delete-workspace'; workspaceId: string }
  | { type: 'delete-board'; boardId: string };

export type HomeAction = (destination: HomeDestination) => void;

export type Workspace = {
  id: string;
  name: string;
  iconId: number;
  boardCount: number;
  lastVisitedAt: string;
};

export type Board = {
  id: string;
  name: string;
  iconId: number;
  workspaceId: string;
  workspaceName: string;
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
