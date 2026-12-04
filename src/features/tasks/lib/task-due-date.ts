/** Civil picker values never convert a saved offset timestamp through the browser timezone. */
export function dueDateParts(value: string | null) {
  const match = value?.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})(:\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/,
  );
  if (!match) return { date: null, time: '', seconds: ':00', offset: null };
  return {
    date: new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
    time: match[4] ?? '',
    seconds: match[5] ?? ':00',
    offset: match[6] ?? null,
  };
}
export const validDueTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const pad = (value: number) => String(value).padStart(2, '0');

export function dueDateFromPicker(original: string | null, day: Date, time: string): string {
  if (!validDueTime(time) || Number.isNaN(day.getTime()))
    throw new Error('Choose a date and time.');
  const parts = dueDateParts(original);
  if (parts.date?.getTime() === day.getTime() && parts.time === time && original) return original;
  const date = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
  const local = new Date(`${date}T${time}:00`);
  if (
    !parts.offset &&
    (local.getHours() !== Number(time.slice(0, 2)) || local.getMinutes() !== Number(time.slice(3)))
  )
    throw new Error('This local time does not exist. Choose another time.');
  const minutes = -local.getTimezoneOffset();
  const offset =
    parts.offset ??
    `${minutes >= 0 ? '+' : '-'}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`;
  return `${date}T${time}${parts.time === time ? parts.seconds : ':00'}${offset}`;
}
