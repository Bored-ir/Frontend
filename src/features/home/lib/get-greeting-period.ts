export type GreetingPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export function getGreetingPeriod(date: Date): GreetingPeriod {
  const hour = date.getHours();
  if (hour < 12 && hour > 6) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 20) return 'evening';
  return 'night';
}
