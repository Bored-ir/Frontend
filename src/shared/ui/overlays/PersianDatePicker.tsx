import { DatePicker, type DatePickerProps } from './DatePicker';

export type PersianDatePickerProps = Omit<DatePickerProps, 'calendar'>;

/** Solar Hijri months, Persian labels/numerals, RTL and Saturday-first weeks by default. */
export function PersianDatePicker(props: PersianDatePickerProps) {
  return <DatePicker {...props} calendar="persian" />;
}
