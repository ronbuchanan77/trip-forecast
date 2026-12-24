import { type CalendarDate, daysBetween } from './calendarDate';
import type { Trip } from './trip';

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

// Until trips have days, a trip lasts one day: its start date.
export function arrangeTrips(trips: Trip[], today: CalendarDate): TripList {
  const soonestFirst = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return {
    upcoming: soonestFirst
      .filter((trip) => trip.startDate >= today)
      .map((trip) => ({ trip, countdown: countdownTo(trip.startDate, today) })),
    past: soonestFirst
      .filter((trip) => trip.startDate < today)
      .reverse()
      .map((trip) => ({ trip })),
  };
}

function countdownTo(startDate: CalendarDate, today: CalendarDate): string {
  const days = daysBetween(today, startDate);
  if (days === 0) return 'Starts today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}
