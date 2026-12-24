import type { CalendarDate } from './calendarDate';
import type { DayDraft } from './trip';
import { dateOfDay, endDate } from './tripDates';

/** The part of a trip that edits change. Dates follow from it: see `dateOfDay`. */
export interface Itinerary {
  startDate: CalendarDate;
  days: DayDraft[];
}

/** Adds a day after the one at `position`, in the same place. */
export function insertDayAfter({ startDate, days }: Itinerary, position: number): Itinerary {
  return {
    startDate,
    days: [...days.slice(0, position + 1), blankDayAt(days[position]), ...days.slice(position + 1)],
  };
}

/** Adds a day before day 1, in the same place. The start date stays, so every other day moves. */
export function insertDayBeforeFirst({ startDate, days }: Itinerary): Itinerary {
  return { startDate, days: [blankDayAt(days[0]), ...days] };
}

/** Removes a day. The start date stays, so later days move one day earlier. */
export function deleteDay({ startDate, days }: Itinerary, position: number): Itinerary {
  return { startDate, days: days.filter((_, index) => index !== position) };
}

const blankDayAt = ({ location }: DayDraft): DayDraft => ({
  location,
  title: '',
  notes: '',
  isDeparture: false,
});

export interface ChangePreview {
  oldEnd: CalendarDate;
  newEnd: CalendarDate;
  /** Existing days whose date changes, in their new order. */
  moved: { day: DayDraft; from: CalendarDate; to: CalendarDate }[];
}

/** What an edit will do to the trip's dates. */
export function previewChange(before: Itinerary, after: Itinerary): ChangePreview {
  const oldDates = new Map(before.days.map(({ id }, position) => [id, dateOfDay(before, position)]));
  return {
    oldEnd: endDate(before),
    newEnd: endDate(after),
    moved: after.days.flatMap((day, position) => {
      const from = day.id === undefined ? undefined : oldDates.get(day.id);
      const to = dateOfDay(after, position);
      return from && from !== to ? [{ day, from, to }] : [];
    }),
  };
}
