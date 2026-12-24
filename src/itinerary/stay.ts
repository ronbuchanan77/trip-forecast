import type { Place } from './location';
import type { DayDraft } from './trip';

export interface Stay {
  place: Place;
  nights: number;
  /** Also add the day the user leaves, at the same place. */
  departureDay: boolean;
}

/**
 * Adds a stay after the existing days: one day per night. If the trip ends with a departure
 * day, that becomes the first day here, because a travel day belongs to where the user sleeps.
 */
export function addStay(days: DayDraft[], { place, nights, departureDay }: Stay): DayDraft[] {
  const newDay = (isDeparture: boolean): DayDraft => ({
    location: place,
    title: '',
    notes: '',
    isDeparture,
  });
  const nightDays = Array.from({ length: nights }, () => newDay(false));

  const last = days.at(-1);
  if (last?.isDeparture) {
    nightDays[0] = { ...last, location: place, isDeparture: false };
    days = days.slice(0, -1);
  }
  return [...days, ...nightDays, ...(departureDay ? [newDay(true)] : [])];
}
