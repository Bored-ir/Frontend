import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { Button } from '../primitives/Button';
import { DatePicker } from './DatePicker';
import { DatePickerPopover } from './DatePickerPopover';
import { PersianDatePicker } from './PersianDatePicker';
import { PersianDatePickerPopover } from './PersianDatePickerPopover';

const englishDate = new Intl.DateTimeFormat('en', { calendar: 'gregory', dateStyle: 'full' });
const persianDate = new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', dateStyle: 'full' });
const persianMonth = (date: Date) =>
  new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', month: 'long', year: 'numeric' }).format(
    date,
  );
const day = (date: Date, formatter = englishDate) =>
  screen.getByRole('button', { name: formatter.format(date) });
const enabledDays = () =>
  within(screen.getByRole('grid'))
    .getAllByRole<HTMLButtonElement>('button')
    .filter((button) => !button.disabled);

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 2, 1, 12) }));
afterEach(() => vi.useRealTimers());

test('a cross-month 14-day sprint enables exactly its inclusive local dates', () => {
  const change = vi.fn();
  render(
    <DatePicker
      value={null}
      onChange={change}
      minDate={new Date(2026, 10, 23, 23, 59)}
      maxDate={new Date(2026, 11, 6, 0, 1)}
    />,
  );
  expect(screen.getByRole('grid')).toHaveAccessibleName('November 2026');
  expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  expect(enabledDays()).toHaveLength(8);
  expect(day(new Date(2026, 10, 22))).toBeDisabled();
  fireEvent.click(day(new Date(2026, 10, 22)));
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  fireEvent.click(day(new Date(2026, 10, 23)));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).toHaveBeenLastCalledWith(new Date(2026, 10, 23));

  fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
  expect(screen.getByRole('grid')).toHaveAccessibleName('December 2026');
  expect(enabledDays()).toHaveLength(6);
  expect(day(new Date(2026, 11, 7))).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  fireEvent.click(day(new Date(2026, 11, 6)));
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 6));
});

test('all keyboard moves stay inside the sprint and retain a single day tab stop', () => {
  render(
    <DatePicker
      value={new Date(2026, 10, 23)}
      onChange={() => undefined}
      minDate={new Date(2026, 10, 23)}
      maxDate={new Date(2026, 11, 6)}
    />,
  );
  const first = day(new Date(2026, 10, 23));
  first.focus();
  for (const key of ['ArrowLeft', 'ArrowUp', 'Home', 'PageUp']) {
    fireEvent.keyDown(first, { key });
    expect(first).toHaveFocus();
  }
  fireEvent.keyDown(first, { key: 'ArrowDown' });
  const novemberEnd = day(new Date(2026, 10, 30));
  expect(novemberEnd).toHaveFocus();
  fireEvent.keyDown(novemberEnd, { key: 'ArrowRight' });
  const decemberStart = day(new Date(2026, 11, 1));
  expect(decemberStart).toHaveFocus();
  fireEvent.keyDown(decemberStart, { key: 'PageDown' });
  const last = day(new Date(2026, 11, 6));
  expect(last).toHaveFocus();
  for (const key of ['ArrowRight', 'ArrowDown', 'End', 'PageDown']) {
    fireEvent.keyDown(last, { key });
    expect(last).toHaveFocus();
  }
  expect(screen.getByRole('grid').querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
});

test('new sprint bounds discard stale drafts and prevent applying an out-of-range value', () => {
  const change = vi.fn();
  const value = new Date(2026, 10, 25);
  const { rerender } = render(<DatePicker value={value} onChange={change} />);
  fireEvent.click(day(new Date(2026, 10, 28)));
  rerender(
    <DatePicker
      value={value}
      onChange={change}
      minDate={new Date(2026, 11, 1)}
      maxDate={new Date(2026, 11, 14)}
    />,
  );
  expect(screen.getByRole('grid')).toHaveAccessibleName('December 2026');
  expect(screen.getByRole('grid').querySelector('[aria-selected="true"]')).toBeNull();
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(day(new Date(2026, 11, 1)));
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).toHaveBeenCalledWith(new Date(2026, 11, 1));
});

test.each([
  { minDate: new Date(2026, 10, 20), maxDate: new Date(2026, 10, 10) },
  { minDate: new Date(NaN), maxDate: new Date(2026, 10, 10) },
])('empty or invalid sprint bounds fail closed and still allow clearing: %j', (bounds) => {
  const change = vi.fn();
  render(<DatePicker value={new Date(2026, 10, 12)} onChange={change} {...bounds} />);
  expect(enabledDays()).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(change).toHaveBeenCalledWith(null);
});

test('a one-day sprint keeps that day selectable regardless of boundary times', () => {
  render(
    <DatePicker
      value={null}
      onChange={() => undefined}
      minDate={new Date(2026, 10, 23, 23)}
      maxDate={new Date(2026, 10, 23, 1)}
    />,
  );
  expect(enabledDays()).toEqual([day(new Date(2026, 10, 23))]);
  expect(enabledDays()[0]).toHaveAttribute('tabindex', '0');
});

test.each([
  { value: new Date(2025, 2, 20), month: 'اسفند ۱۴۰۳', days: 30, lastDay: '۳۰' },
  { value: new Date(2026, 2, 20), month: 'اسفند ۱۴۰۴', days: 29, lastDay: '۲۹' },
])('Solar Hijri Esfand has the correct leap-year length: $month', ({ value, days, lastDay }) => {
  const change = vi.fn();
  render(<PersianDatePicker value={value} onChange={change} />);
  expect(screen.getByRole('grid')).toHaveAccessibleName(persianMonth(value));
  expect(enabledDays()).toHaveLength(days);
  expect(day(value, persianDate)).toHaveTextContent(lastDay);
  expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('شنبه');
  fireEvent.click(screen.getByRole('button', { name: 'ماه بعد' }));
  expect(screen.getByRole('grid')).toHaveAccessibleName(
    persianMonth(new Date(value.getFullYear(), 2, 21)),
  );
  expect(enabledDays()).toHaveLength(31);
  const nowruz = new Date(value.getFullYear(), 2, 21);
  expect(day(nowruz, persianDate)).toHaveTextContent('۱');
  fireEvent.click(day(nowruz, persianDate));
  fireEvent.click(screen.getByRole('button', { name: 'انتخاب' }));
  expect(change).toHaveBeenLastCalledWith(nowruz);
  fireEvent.click(screen.getByRole('button', { name: 'ماه قبل' }));
  expect(screen.getByRole('grid')).toHaveAccessibleName(persianMonth(value));
});

test('Persian PageDown clamps a 31-day month to the next 30-day month', () => {
  render(<PersianDatePicker value={new Date(2025, 8, 22)} onChange={() => undefined} />);
  const last = day(new Date(2025, 8, 22), persianDate);
  expect(last).toHaveTextContent('۳۱');
  fireEvent.keyDown(last, { key: 'PageDown' });
  expect(screen.getByRole('grid')).toHaveAccessibleName(persianMonth(new Date(2025, 9, 22)));
  expect(day(new Date(2025, 9, 22), persianDate)).toHaveFocus();
  expect(enabledDays()).toHaveLength(30);
});

test('a Persian locale alone retains Gregorian dates and allows partial label overrides', () => {
  const change = vi.fn();
  render(
    <DatePicker
      value={new Date(2026, 10, 12)}
      onChange={change}
      locale="fa-IR"
      weekStartsOn={6}
      labels={{ apply: 'انتخاب تاریخ میلادی' }}
    />,
  );
  expect(screen.getByRole('grid')).toHaveAccessibleName(/نوامبر/);
  expect(enabledDays()).toHaveLength(30);
  expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('شنبه');
  fireEvent.click(screen.getByRole('button', { name: 'انتخاب تاریخ میلادی' }));
  expect(change).toHaveBeenCalledWith(new Date(2026, 10, 12));
  expect(screen.getByRole('button', { name: 'Clear' })).toBeEnabled();
});

test('Persian bounds apply to actual local dates across Nowruz', () => {
  render(
    <PersianDatePicker
      value={new Date(2026, 2, 20)}
      onChange={() => undefined}
      minDate={new Date(2026, 2, 18)}
      maxDate={new Date(2026, 2, 23)}
    />,
  );
  expect(enabledDays()).toHaveLength(3);
  const esfandEnd = day(new Date(2026, 2, 20), persianDate);
  // jsdom does not inherit computed direction; real inherited RTL is covered in Playwright.
  esfandEnd.style.direction = 'rtl';
  fireEvent.keyDown(esfandEnd, { key: 'ArrowLeft' });
  const nowruz = day(new Date(2026, 2, 21), persianDate);
  expect(nowruz).toHaveFocus();
  expect(screen.getByRole('grid')).toHaveAccessibleName(persianMonth(new Date(2026, 2, 21)));
  expect(enabledDays()).toHaveLength(3);
  expect(day(new Date(2026, 2, 24), persianDate)).toBeDisabled();
  expect(screen.getByRole('button', { name: 'ماه بعد' })).toBeDisabled();
});

test.each(['gregory', 'persian'] as const)(
  '%s popovers forward limits and restore trigger focus',
  (calendar) => {
    const change = vi.fn();
    const Picker = calendar === 'persian' ? PersianDatePickerPopover : DatePickerPopover;
    const formatter = calendar === 'persian' ? persianDate : englishDate;
    render(
      <Picker
        value={null}
        onChange={change}
        minDate={new Date(2026, 2, 18)}
        maxDate={new Date(2026, 2, 23)}
        surface="glass"
        trigger={<Button>Choose sprint day</Button>}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Choose sprint day' });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toHaveAccessibleName(
      calendar === 'persian' ? 'انتخاب تاریخ' : 'Pick a date',
    );
    expect(day(new Date(2026, 2, 17), formatter)).toBeDisabled();
    const first = day(new Date(2026, 2, 18), formatter);
    expect(first).toHaveFocus();
    fireEvent.click(first);
    fireEvent.click(
      screen.getByRole('button', { name: calendar === 'persian' ? 'انتخاب' : 'Apply' }),
    );
    expect(change).toHaveBeenLastCalledWith(new Date(2026, 2, 18));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  },
);

test('saving a bounded date disables the calendar and its time field until the save finishes', async () => {
  let rejectSave: (error: Error) => void = () => {};
  const pendingSave = new Promise<void>((_, reject) => {
    rejectSave = reject;
  });
  render(
    <DatePickerPopover
      value={new Date(2026, 2, 18)}
      minDate={new Date(2026, 2, 18)}
      maxDate={new Date(2026, 3, 2)}
      onChange={() => pendingSave}
      trigger={<Button>Choose date and time</Button>}
    >
      <label>
        Due time
        <input type="time" defaultValue="09:00" />
      </label>
    </DatePickerPopover>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Choose date and time' }));
  const selected = day(new Date(2026, 2, 19));
  const nextMonth = screen.getByRole('button', { name: 'Next month' });
  const apply = screen.getByRole('button', { name: 'Apply' });
  const time = screen.getByLabelText('Due time');
  fireEvent.click(selected);
  fireEvent.change(time, { target: { value: '09:45' } });
  fireEvent.click(apply);
  expect(enabledDays()).toHaveLength(0);
  expect(nextMonth).toBeDisabled();
  expect(apply).toBeDisabled();
  expect(time).toBeDisabled();

  await act(async () => {
    rejectSave(new Error('Save failed'));
  });
  expect(screen.getByRole('alert')).toHaveTextContent('Save failed');
  expect(day(new Date(2026, 2, 17))).toBeDisabled();
  expect(selected.closest('[role="gridcell"]')).toHaveAttribute('aria-selected', 'true');
  expect(nextMonth).toBeEnabled();
  expect(apply).toBeEnabled();
  expect(time).toBeEnabled();
  expect(time).toHaveValue('09:45');
});
