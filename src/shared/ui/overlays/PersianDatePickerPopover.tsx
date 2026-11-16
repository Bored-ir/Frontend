import { DatePickerPopover, type DatePickerPopoverProps } from './DatePickerPopover';

export type PersianDatePickerPopoverProps = Omit<DatePickerPopoverProps, 'calendar'>;

export function PersianDatePickerPopover(props: PersianDatePickerPopoverProps) {
  return <DatePickerPopover {...props} calendar="persian" />;
}
