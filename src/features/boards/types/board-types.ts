import type { SprintTask, TaskPerson } from '../../tasks/public-api';

export type BoardColumn = {
  id: string;
  name: string;
  persian: string;
  order: number;
  tone: 'neutral' | 'purple' | 'amber' | 'peach';
  completion: 'unfinished' | 'complete';
};
export type SprintBoardData = {
  projectId: string;
  boardId: string;
  sprintId: string;
  workspace: string;
  columns: BoardColumn[];
  tasks: SprintTask[];
  people: TaskPerson[];
};
export type BoardLocale = 'en' | 'fa';
