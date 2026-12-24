/** A calendar date, `YYYY-MM-DD`. Never a timestamp, so time zones cannot shift it. */
export type CalendarDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from one date to another. Counts in UTC, where every day is 24 hours. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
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

/** "Tue, Jun 1 – Fri, Jun 4, 2027", or a single date when both are the same. */
export function shortDateRange(from: CalendarDate, to: CalendarDate): string {
  if (from === to) return shortDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${sameYear ? shortDateNoYear(from) : shortDate(from)} – ${shortDate(to)}`;
}

/** "Tue, Jun 1" */
export function shortDateNoYear(date: CalendarDate): string {
  return format(date, { weekday: 'short', month: 'short', day: 'numeric' });
}

/** "Tuesday, June 1, 2027" */
export function longDate(date: CalendarDate): string {
  return format(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

/** "Tue" */
export function shortWeekday(date: CalendarDate): string {
  return format(date, { weekday: 'short' });
}

/** "June 1" */
export function dayAndMonth(date: CalendarDate): string {
  return format(date, { month: 'long', day: 'numeric' });
}

/** "June 2027" */
export function monthAndYear(date: CalendarDate): string {
  return format(date, { month: 'long', year: 'numeric' });
}

function format(date: CalendarDate, options: Intl.DateTimeFormatOptions): string {
  return new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}
