export type BurndownRole = 'admin' | 'member';
export type BurndownAccessMode = 'disable' | 'view' | 'edit';
export type BurndownPageState = 'normal' | 'empty' | 'loading' | 'forbidden';
export type BurndownLanguage = 'en' | 'fa';
export type BurndownTheme = 'light' | 'dark';

export type BurndownSprint = {
  id: string;
  number: number;
  startDate: string;
  durationDays: number;
  initialPoints: number;
  taskCount: number;
  active: boolean;
  selectedDay: number;
};

export type BurndownMember = {
  id: string;
  name: string;
  title: 'leadEngineer' | 'frontendDeveloper' | 'backendArchitect' | 'designLead';
};

export type DailyEffortRecord = {
  id: string;
  date: string;
  memberId: string;
  actualPoints: number;
  estimatedPoints: number;
  completedTasks: number;
  description: string;
};

export type DailyEffortForm = {
  date: string;
  actualPoints: string;
  estimatedPoints: string;
  description: string;
};

export type BurndownPreviewConfiguration = {
  theme: BurndownTheme;
  role: BurndownRole;
  pageState: BurndownPageState;
  language: BurndownLanguage;
};
