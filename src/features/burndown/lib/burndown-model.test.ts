import { expect, test } from 'vitest';

import {
  buildBurndownObservations,
  getDailyEffortPointValues,
  getSprintSummary,
  parseStoryPointsToHundredths,
  sprintDayDate,
} from './burndown-model';
import type { BurndownSprint, DailyEffortForm, DailyEffortRecord } from '../types/burndown';

const sprint: BurndownSprint = {
  id: 'fixture-sprint',
  number: 7,
  startDate: '2026-11-03',
  durationDays: 4,
  initialPoints: 12,
  taskCount: 5,
  active: true,
  selectedDay: 1,
};

const efforts: DailyEffortRecord[] = [
  {
    id: 'fixture-effort-1',
    date: '2026-11-04',
    memberId: 'fixture-member-a',
    actualPoints: 2.25,
    estimatedPoints: 3.5,
    completedTasks: 1,
    description: 'Completed the input validation work.',
  },
  {
    id: 'fixture-effort-2',
    date: '2026-11-06',
    memberId: 'fixture-member-b',
    actualPoints: 4.5,
    estimatedPoints: 2,
    completedTasks: 2,
    description: 'Finished the chart transformation.',
  },
];

test('parses point values to hundredths and rejects malformed or over-precise values', () => {
  expect(parseStoryPointsToHundredths(' 2.5 ')).toBe(250);
  expect(parseStoryPointsToHundredths('.07')).toBe(7);
  expect(parseStoryPointsToHundredths('0')).toBe(0);
  expect(parseStoryPointsToHundredths('1.234')).toBeNull();
  expect(parseStoryPointsToHundredths('-1')).toBeNull();
  expect(parseStoryPointsToHundredths('')).toBeNull();
});

test('requires at least one effort value and converts valid form values consistently', () => {
  const emptyForm: DailyEffortForm = {
    date: '2026-11-03',
    actualPoints: '',
    estimatedPoints: ' ',
    description: '',
  };
  expect(getDailyEffortPointValues(emptyForm)).toBeNull();
  expect(
    getDailyEffortPointValues({ ...emptyForm, actualPoints: '1.25', estimatedPoints: '' }),
  ).toEqual({ actualPoints: 1.25, estimatedPoints: 0 });
  expect(
    getDailyEffortPointValues({ ...emptyForm, actualPoints: '0', estimatedPoints: '0.4' }),
  ).toEqual({ actualPoints: 0, estimatedPoints: 0.4 });
  expect(
    getDailyEffortPointValues({ ...emptyForm, actualPoints: '1.001', estimatedPoints: '2' }),
  ).toBeNull();
});

test('calculates sprint summary only through the selected date and clamps remaining points', () => {
  expect(getSprintSummary(sprint, efforts, '2026-11-04')).toEqual({
    totalCommitted: 12,
    completedPoints: 2.25,
    completedPercentage: 18.75,
    remainingPoints: 9.75,
    remainingPercentage: 81.25,
    taskCount: 5,
    completedTasks: 1,
  });

  const overCompletion = [{ ...efforts[0]!, actualPoints: 20, completedTasks: 8 }];
  const summary = getSprintSummary(sprint, overCompletion, '2026-11-04');
  expect(summary.remainingPoints).toBe(0);
  expect(summary.completedTasks).toBe(sprint.taskCount);
});

test('handles empty efforts and zero commitment without invalid summary percentages', () => {
  const zeroSprint = { ...sprint, initialPoints: 0, taskCount: 0 };
  expect(getSprintSummary(zeroSprint, [], '2026-11-03')).toEqual({
    totalCommitted: 0,
    completedPoints: 0,
    completedPercentage: 0,
    remainingPoints: 0,
    remainingPercentage: 0,
    taskCount: 0,
    completedTasks: 0,
  });
});

test('builds ideal and actual observations while leaving unreported days as gaps', () => {
  const observations = buildBurndownObservations(
    sprint,
    efforts,
    (_date, day) => `fixture day ${day}`,
  );

  expect(observations).toEqual([
    {
      id: '2026-11-03',
      label: 'fixture day 1',
      ideal: 12,
      actual: 12,
      estimated: 12,
    },
    {
      id: '2026-11-04',
      label: 'fixture day 2',
      ideal: 8,
      actual: 9.75,
      estimated: 8.5,
      actualCompleted: 2.25,
      actualRemaining: 9.75,
      estimatedCompleted: 3.5,
      estimatedRemaining: 8.5,
    },
    {
      id: '2026-11-05',
      label: 'fixture day 3',
      ideal: 4,
      actual: null,
      estimated: null,
    },
    {
      id: '2026-11-06',
      label: 'fixture day 4',
      ideal: 0,
      actual: 5.25,
      estimated: 6.5,
      actualCompleted: 6.75,
      actualRemaining: 5.25,
      estimatedCompleted: 5.5,
      estimatedRemaining: 6.5,
    },
  ]);
});

test('supports empty and zero-point chart data and omits estimates when requested', () => {
  const empty = buildBurndownObservations(
    { ...sprint, initialPoints: 0 },
    [],
    (_date, day) => String(day),
    false,
  );

  expect(empty).toHaveLength(sprint.durationDays);
  expect(empty.map(({ ideal, actual }) => [ideal, actual])).toEqual([
    [0, null],
    [0, null],
    [0, null],
    [0, null],
  ]);
  expect(empty.every((observation) => !('estimated' in observation))).toBe(true);
  expect(sprintDayDate(sprint, 4)).toBe('2026-11-06');
});
