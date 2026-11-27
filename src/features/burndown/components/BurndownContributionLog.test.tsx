import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { burndownCopy } from '../lib/translations';
import type { BurndownMember, BurndownSprint, DailyEffortRecord } from '../types/burndown';
import { BurndownContributionLog } from './BurndownContributionLog';

vi.mock('../../../shared/ui/primitives/icons', () => {
  const Icon = ({ className }: { className?: string }) => (
    <svg className={className} aria-hidden="true" />
  );
  return {
    AlertIcon: Icon,
    CheckIcon: Icon,
    ChevronDownIcon: Icon,
    EyeIcon: Icon,
    EyeOffIcon: Icon,
    SearchIcon: Icon,
    SpinnerIcon: Icon,
    UploadIcon: Icon,
  };
});

const copy = burndownCopy.en;

const sprint: BurndownSprint = {
  id: 'filter-fixture-sprint',
  number: 3,
  startDate: '2026-11-03',
  durationDays: 4,
  initialPoints: 10,
  taskCount: 3,
  active: true,
  selectedDay: 1,
};

const members: BurndownMember[] = [
  { id: 'fixture-member-a', name: 'Riley Example', title: 'leadEngineer' },
  { id: 'fixture-member-b', name: 'Jordan Example', title: 'frontendDeveloper' },
];

const records: DailyEffortRecord[] = [
  {
    id: 'fixture-record-a1',
    date: '2026-11-03',
    memberId: 'fixture-member-a',
    actualPoints: 1,
    estimatedPoints: 1.5,
    completedTasks: 1,
    description: 'First fixture report',
  },
  {
    id: 'fixture-record-b1',
    date: '2026-11-03',
    memberId: 'fixture-member-b',
    actualPoints: 2,
    estimatedPoints: 2,
    completedTasks: 0,
    description: 'Second fixture report',
  },
  {
    id: 'fixture-record-b2',
    date: '2026-11-05',
    memberId: 'fixture-member-b',
    actualPoints: 1.25,
    estimatedPoints: 1,
    completedTasks: 1,
    description: 'Third fixture report',
  },
];

function renderLog() {
  return render(
    <BurndownContributionLog
      copy={copy}
      records={records}
      sprintRecords={records}
      sprint={sprint}
      members={members}
      language="en"
    />,
  );
}

function selectOption(fieldName: string, optionName: string) {
  fireEvent.click(screen.getByRole('button', { name: fieldName }));
  fireEvent.click(screen.getByRole('option', { name: optionName }));
}

test('filters contribution rows by a synthetic member selection', () => {
  renderLog();

  selectOption(copy.filterMember, 'Jordan Example');

  expect(screen.queryByText('First fixture report')).not.toBeInTheDocument();
  expect(screen.getAllByText('Second fixture report')).toHaveLength(2);
  expect(screen.getAllByText('Third fixture report')).toHaveLength(2);
});

test('filters contribution rows by date', () => {
  renderLog();

  selectOption(copy.date, 'Day 3 · Nov 05');

  expect(screen.queryByText('First fixture report')).not.toBeInTheDocument();
  expect(screen.queryByText('Second fixture report')).not.toBeInTheDocument();
  expect(screen.getAllByText('Third fixture report')).toHaveLength(2);
});

test('combines member and date filters and shows the empty state for no matches', () => {
  renderLog();

  selectOption(copy.filterMember, 'Jordan Example');
  selectOption(copy.date, 'Day 3 · Nov 05');

  expect(screen.queryByText('First fixture report')).not.toBeInTheDocument();
  expect(screen.queryByText('Second fixture report')).not.toBeInTheDocument();
  expect(screen.getAllByText('Third fixture report')).toHaveLength(2);

  selectOption(copy.filterMember, 'Riley Example');

  expect(screen.getByText(copy.noLog)).toBeInTheDocument();
  expect(screen.queryByText('Third fixture report')).not.toBeInTheDocument();
});
