import type { CalendarDate } from './calendarDate';
import type { Location, Place } from './location';

export interface Day {
  id: number;
  location: Location;
  title: string;
  notes: string;
  /** Added automatically at the end of a stay. The next stay takes this day over. */
  isDeparture: boolean;
}

/** A day that may not be saved yet: a new one has no id, and its place may be new too. */
export interface DayDraft extends Omit<Day, 'id' | 'location'> {
  id?: number;
  location: Location | Place;
}

export interface Trip {
  id: number;
  name: string;
  startDate: CalendarDate;
  /** In order. Each day's date comes from its position: see `dateOfDay`. */
  days: Day[];
}
