import { expect, test } from 'vitest';
import { testStatus } from '../api/board-test-fixtures';
import { sprintCalendar } from './sprint-timing';

test.each([
  ['one-day sprint', '2026-11-29T23:59:00Z', 1, '2026-11-29', '2026-11-29'],
  ['month and leap year', '2024-02-28T21:00:00Z', 4, '2024-02-28', '2024-03-02'],
  ['following sprint', '2024-03-03T21:00:00Z', 4, '2024-03-03', '2024-03-06'],
  ['year boundary', '2025-12-31T12:00:00Z', 2, '2025-12-31', '2026-01-01'],
  ['spring DST', '2026-03-07T23:50:00-08:00', 3, '2026-03-08', '2026-03-10'],
  ['autumn DST', '2026-10-25T00:30:00+02:00', 3, '2026-10-24', '2026-10-26'],
  [
    'positive offset before UTC midnight',
    '2026-01-01T00:15:00+03:30',
    1,
    '2025-12-31',
    '2025-12-31',
  ],
])('%s keeps inclusive UTC calendar dates', (_, start, duration, from, to) => {
  const timing = { ...testStatus, sprint_start_at: start, sprint_duration_days: duration };
  for (const locale of ['en', 'fa'] as const) {
    expect(sprintCalendar(timing, locale)?.dates).toEqual({ start_date: from, end_date: to });
  }
});

test('missing or invalid status does not produce a range', () => {
  expect(sprintCalendar(undefined, 'en')).toBeUndefined();
  expect(sprintCalendar({ ...testStatus, sprint_start_at: null }, 'en')).toBeUndefined();
  expect(sprintCalendar({ ...testStatus, sprint_duration_days: 0 }, 'en')).toBeUndefined();
});
