import { addDays, type CalendarDate } from './calendarDate';
import type { Location } from './location';
import type { Trip } from './trip';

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

/** Where the trip is on each of its dates. */
export interface Stop {
  location: Location;
  date: CalendarDate;
}

export function stopsOf(trip: Trip): Stop[] {
  return trip.days.map(({ location }, position) => ({ location, date: dateOfDay(trip, position) }));
}
