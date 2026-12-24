import { type CalendarDate, daysBetween } from './calendarDate';
import type { Trip } from './trip';
import { endDate } from './tripDates';

export interface TripListEntry {
  trip: Trip;
}

export interface UpcomingTripEntry extends TripListEntry {
  countdown: string;
}

export interface TripList {
  /** Current and upcoming trips, soonest first. */
  upcoming: UpcomingTripEntry[];
  /** Finished trips, most recent first. */
  past: TripListEntry[];
}

export function arrangeTrips(trips: Trip[], today: CalendarDate): TripList {
  const isPast = (trip: Trip) => endDate(trip) < today;
  return {
    upcoming: trips
      .filter((trip) => !isPast(trip))
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((trip) => ({ trip, countdown: countdown(trip, today) })),
    past: trips
      .filter(isPast)
      .sort((a, b) => endDate(b).localeCompare(endDate(a)))
      .map((trip) => ({ trip })),
  };
}

function countdown({ startDate, days }: Trip, today: CalendarDate): string {
  const daysAway = daysBetween(today, startDate);
  if (daysAway < 0) return `Day ${1 - daysAway} of ${days.length}`;
  if (daysAway === 0) return 'Starts today';
  if (daysAway === 1) return 'Tomorrow';
  return `In ${daysAway} days`;
}
