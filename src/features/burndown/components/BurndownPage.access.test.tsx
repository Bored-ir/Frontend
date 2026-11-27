import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import type { useBurndownBoard } from '../hooks/useBurndownBoard';
import type { BurndownMember, BurndownSprint, DailyEffortRecord } from '../types/burndown';
import { BurndownPage } from './BurndownPage';

const synthetic = vi.hoisted(() => ({
  useBoardMock: vi.fn(),
  sprint: {
    id: 'access-fixture-sprint',
    number: 2,
    startDate: '2026-11-03',
    durationDays: 3,
    initialPoints: 6,
    taskCount: 2,
    active: true,
    selectedDay: 1,
  } satisfies BurndownSprint,
  member: {
    id: 'access-fixture-member',
    name: 'Casey Example',
    title: 'leadEngineer',
  } satisfies BurndownMember,
  effort: {
    id: 'access-fixture-effort',
    date: '2026-11-03',
    memberId: 'access-fixture-member',
    actualPoints: 1,
    estimatedPoints: 2,
    completedTasks: 1,
    description: 'Synthetic access fixture.',
  } satisfies DailyEffortRecord,
}));

vi.mock('../hooks/useBurndownBoard', () => ({ useBurndownBoard: synthetic.useBoardMock }));
vi.mock('../lib/mock-data', () => ({
  burndownSprints: [synthetic.sprint],
  burndownMembers: [synthetic.member],
}));
vi.mock('../../../shared/ui/charts/BurndownChart', () => ({
  BurndownChart: ({ title }: { title: string }) => <div data-testid="burndown-chart">{title}</div>,
}));
vi.mock('../../../shared/ui/glass', () => ({ glassFieldClass: 'fixture-glass-field' }));
vi.mock('../../../shared/ui/primitives/Button', () => ({
  Button: ({
    children,
    disabled,
    onClick,
    type,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
    type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  }) => (
    <button disabled={disabled} onClick={onClick} type={type}>
      {children}
    </button>
  ),
}));
vi.mock('../../../shared/ui/primitives/StatCard', () => ({
  StatCard: ({ label }: { label: string }) => <div>{label}</div>,
}));
vi.mock('../../../shared/ui/primitives/Input', () => ({
  SelectField: ({ label }: { label?: string }) => <button type="button">{label}</button>,
}));
vi.mock('../../../shared/ui/primitives/icons', () => {
  const Icon = () => <svg aria-hidden="true" />;
  return { CalendarIcon: Icon, FilterIcon: Icon };
});
vi.mock('./BurndownIcons', () => {
  const Icon = () => <svg aria-hidden="true" />;
  return { CsvIcon: Icon, SprintAccessIcon: Icon, SummaryIcon: Icon };
});
vi.mock('./BurndownDailyEffort', () => ({
  BurndownDailyEffort: ({ canEdit }: { canEdit: boolean }) => (
    <div data-testid="daily-effort" data-can-edit={String(canEdit)} />
  ),
}));
vi.mock('./BurndownContributionLog', () => ({
  BurndownContributionLog: () => <div data-testid="contribution-log" />,
}));

const sprint = synthetic.sprint;
const effort = synthetic.effort;

function renderMemberPage(
  accessMode: 'disable' | 'view' | 'edit',
  pageState: 'normal' | 'empty' | 'loading' = 'normal',
) {
  const board: ReturnType<typeof useBurndownBoard> = {
    sprintId: sprint.id,
    activeSprint: sprint,
    selectedDate: sprint.startDate,
    efforts: [effort],
    memberFilter: '',
    accessMode,
    form: {
      date: sprint.startDate,
      actualPoints: '1',
      estimatedPoints: '2',
      description: 'Synthetic access fixture.',
    },
    canSubmitEffort: true,
    setMemberFilter: vi.fn(),
    changeSprint: vi.fn(),
    changeDate: vi.fn(),
    updateForm: vi.fn(),
    saveEffort: vi.fn((): 'saved' => 'saved'),
    changeAccessMode: vi.fn(),
  };
  synthetic.useBoardMock.mockReturnValue(board);

  return render(
    <BurndownPage configuration={{ theme: 'light', role: 'member', pageState, language: 'en' }} />,
  );
}

afterEach(cleanup);

beforeEach(() => {
  synthetic.useBoardMock.mockReset();
});

test('edit access exposes the daily effort form and other board controls', () => {
  renderMemberPage('edit');

  expect(screen.getByTestId('daily-effort')).toHaveAttribute('data-can-edit', 'true');
  expect(screen.getByTestId('burndown-chart')).toBeInTheDocument();
  expect(screen.getByTestId('contribution-log')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
});

test('view-only access keeps read controls but omits the daily effort form', () => {
  renderMemberPage('view');

  expect(screen.queryByTestId('daily-effort')).not.toBeInTheDocument();
  expect(screen.getByTestId('burndown-chart')).toBeInTheDocument();
  expect(screen.getByTestId('contribution-log')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
});

test('disabled access shows the forbidden state and hides board actions and content', () => {
  renderMemberPage('disable');

  expect(screen.getByText('Oops! Access Denied')).toBeInTheDocument();
  expect(screen.queryByTestId('daily-effort')).not.toBeInTheDocument();
  expect(screen.queryByTestId('burndown-chart')).not.toBeInTheDocument();
  expect(screen.queryByTestId('contribution-log')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
});

test('loading state announces progress without rendering board content', () => {
  renderMemberPage('edit', 'loading');

  expect(screen.getByRole('status')).toHaveTextContent('Loading...');
  expect(screen.queryByTestId('burndown-chart')).not.toBeInTheDocument();
  expect(screen.queryByTestId('contribution-log')).not.toBeInTheDocument();
  expect(screen.queryByTestId('daily-effort')).not.toBeInTheDocument();
});
