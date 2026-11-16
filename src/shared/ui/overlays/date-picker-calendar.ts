export type DatePickerCalendar = 'gregory' | 'persian';

const persianDay = new Intl.DateTimeFormat('en-US', {
  calendar: 'persian',
  numberingSystem: 'latn',
  day: 'numeric',
});

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Calendar-day arithmetic preserves local dates across daylight-saving changes. */
export function addDays(date: Date, days: number): Date {
  const result = startOfDay(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function calendarDay(date: Date, calendar: DatePickerCalendar): number {
  return calendar === 'persian' ? Number(persianDay.format(date)) : date.getDate();
}

export function monthStart(date: Date, calendar: DatePickerCalendar): Date {
  return addDays(date, 1 - calendarDay(date, calendar));
}

export function monthEnd(date: Date, calendar: DatePickerCalendar): Date {
  // Both supported calendars have at most 31 days in a month.
  return addDays(monthStart(addDays(monthStart(date, calendar), 32), calendar), -1);
}

export function moveMonth(date: Date, delta: -1 | 1, calendar: DatePickerCalendar): Date {
  const first = monthStart(date, calendar);
  const target = monthStart(addDays(first, delta === -1 ? -1 : 32), calendar);
  const day = Math.min(
    calendarDay(date, calendar),
    calendarDay(monthEnd(target, calendar), calendar),
  );
  return addDays(target, day - 1);
}
