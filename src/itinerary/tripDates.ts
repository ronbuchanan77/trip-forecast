import { addDays, type CalendarDate } from './calendarDate';

interface Itinerary {
  startDate: CalendarDate;
  days: unknown[];
}

/** The date of the day at a position, counting from 0. */
export function dateOfDay({ startDate }: { startDate: CalendarDate }, position: number) {
  return addDays(startDate, position);
}

/** The trip's last date. A trip with no days yet lasts one day. */
export function endDate({ startDate, days }: Itinerary): CalendarDate {
  return addDays(startDate, Math.max(days.length, 1) - 1);
}
