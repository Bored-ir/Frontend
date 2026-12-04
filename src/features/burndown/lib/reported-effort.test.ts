import { expect, test } from 'vitest';
import { reportChanges, reportForm, reportedEffort } from './reported-effort';
import type { Burndown, BurndownReport } from '../api/burndown-schemas';

const sprint: Burndown['sprint'] = {
  number: 1,
  is_current: true,
  start_date: '2026-11-21',
  end_date: '2026-11-24',
  start_at: '2026-11-21T00:00:00+03:30',
  end_at: '2026-11-25T00:00:00+03:30',
  duration_days: 4,
};
const rows: BurndownReport[] = [
  {
    id: 1,
    report_date: '2026-11-21',
    member_id: 11,
    member_name: 'A',
    estimated: 0,
    done: 0,
    description: '',
  },
  {
    id: 2,
    report_date: '2026-11-21',
    member_id: 22,
    member_name: 'B',
    estimated: 4,
    done: null,
    description: '',
  },
  {
    id: 3,
    report_date: '2026-11-23',
    member_id: 11,
    member_name: 'A',
    estimated: null,
    done: null,
    description: '',
  },
  {
    id: 4,
    report_date: '2026-11-24',
    member_id: 22,
    member_name: 'B',
    estimated: 3,
    done: 2,
    description: '',
  },
];

test('sums available reports and preserves dates, zero and gaps', () => {
  expect(
    reportedEffort(sprint, rows, {}, 'en').map(({ id, actual, estimated }) => [
      id,
      actual,
      estimated,
    ]),
  ).toEqual([
    ['2026-11-21', 0, 4],
    ['2026-11-22', null, null],
    ['2026-11-23', null, null],
    ['2026-11-24', 2, 3],
  ]);
});

test('keeps localized date labels separate from inclusive API dates', () => {
  const id = '2026-11-23';
  const member = rows.filter((entry) => entry.member_id === 11 && entry.report_date === id);
  const observations = reportedEffort(
    sprint,
    member,
    { member_id: 11, date_from: id, date_to: id },
    'fa',
  );
  expect(observations).toEqual([
    {
      id,
      label: expect.stringMatching(/۱۴۰۵/),
      axisLabel: expect.stringMatching(/^روز ۳ · /),
      actual: null,
      estimated: null,
      ideal: null,
    },
  ]);
});

test('omits unchanged report fields and sends explicit clearing and normalized digits', () => {
  const date = '2026-11-21';
  const saved = reportForm(date, rows[0]);
  expect(reportChanges(saved, saved)).toEqual({ report_date: date });
  expect(reportChanges({ ...saved, estimatedPoints: '', actualPoints: '۱۲' }, saved)).toEqual({
    report_date: date,
    estimated: null,
    done: 12,
  });
});
