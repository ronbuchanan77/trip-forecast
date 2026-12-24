/** A calendar date, `YYYY-MM-DD`. Never a timestamp, so time zones cannot shift it. */
export type CalendarDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from one date to another. Counts in UTC, where every day is 24 hours. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS;
}

export function calendarDate(year: number, month: number, day: number): CalendarDate {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

/** Today on the phone's own calendar. */
export function phoneToday(): CalendarDate {
  const now = new Date();
  return calendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** "Tue, Jun 1, 2027" */
export function shortDate(date: CalendarDate): string {
  return format(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

/** "Tuesday, June 1, 2027" */
export function longDate(date: CalendarDate): string {
  return format(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

/** "June 2027" */
export function monthAndYear(date: CalendarDate): string {
  return format(date, { month: 'long', year: 'numeric' });
}

function format(date: CalendarDate, options: Intl.DateTimeFormatOptions): string {
  return new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}
