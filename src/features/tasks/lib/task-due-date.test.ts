import { expect, test } from 'vitest';
import { dueDateFromPicker, dueDateParts, validDueTime } from './task-due-date';

test('opening or applying an unchanged offset deadline preserves its exact timestamp and precision', () => {
  for (const value of ['2026-11-12T00:15:31.123456+03:30', '2026-11-12T23:45:12Z']) {
    const parts = dueDateParts(value);
    expect(parts.date).toEqual(new Date(2026, 10, 12));
    if (!parts.date) throw new Error('Expected a civil date');
    expect(dueDateFromPicker(value, parts.date, parts.time)).toBe(value);
  }
});
test('calendar edits preserve the saved source offset and subminute precision', () => {
  expect(
    dueDateFromPicker('2026-11-12T00:15:31.123456+03:30', new Date(2026, 10, 13), '00:15'),
  ).toBe('2026-11-13T00:15:31.123456+03:30');
  expect(
    dueDateFromPicker('2026-11-12T00:15:31.123456+03:30', new Date(2026, 10, 13), '14:30'),
  ).toBe('2026-11-13T14:30:00+03:30');
});
test('a new deadline requires an explicit valid time and carries the selected local offset', () => {
  for (const time of ['', '24:00', '12:61', '9:30']) {
    expect(validDueTime(time)).toBe(false);
    expect(() => dueDateFromPicker(null, new Date(2026, 10, 12), time)).toThrow();
  }
  const value = dueDateFromPicker(null, new Date(2026, 10, 12), '14:30');
  const instant = new Date(value);
  expect(instant.getFullYear()).toBe(2026);
  expect(instant.getMonth()).toBe(10);
  expect(instant.getDate()).toBe(12);
  expect(instant.getHours()).toBe(14);
  expect(instant.getMinutes()).toBe(30);
});
