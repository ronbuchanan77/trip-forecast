import type { CalendarDate } from './calendarDate';
import type { DayDraft } from './trip';
import { dateOfDay, endDate } from './tripDates';

/** The part of a trip that edits change. Dates follow from it: see `dateOfDay`. */
export interface Itinerary {
  startDate: CalendarDate;
  days: DayDraft[];
}

/** Adds days after the one at `position`, in the same place. */
export function insertDayAfter(
  { startDate, days }: Itinerary,
  position: number,
  count = 1,
): Itinerary {
  return {
    startDate,
    days: [
      ...days.slice(0, position + 1),
      ...blankDaysAt(days[position], count),
      ...days.slice(position + 1),
    ],
  };
}

/** Adds days before day 1, in the same place. The start date stays, so every other day moves. */
export function insertDayBeforeFirst({ startDate, days }: Itinerary, count = 1): Itinerary {
  return { startDate, days: [...blankDaysAt(days[0], count), ...days] };
}

/** Removes a day. The start date stays, so later days move one day earlier. */
export function deleteDay({ startDate, days }: Itinerary, position: number): Itinerary {
  return { startDate, days: days.filter((_, index) => index !== position) };
}

/** Moves a day to another position. Dates stay in order, so the days between shift by one. */
export function moveDay({ startDate, days }: Itinerary, from: number, to: number): Itinerary {
  const rest = days.filter((_, index) => index !== from);
  return { startDate, days: [...rest.slice(0, to), days[from], ...rest.slice(to)] };
}

/** Moves the whole trip to start on another date. */
export function changeStartDate({ days }: Itinerary, startDate: CalendarDate): Itinerary {
  return { startDate, days };
}

/**
 * Where a dragged row lands. It passes each neighbour whose middle its leading edge has crossed,
 * which feels the same whatever the rows' heights.
 */
export function dropPosition(
  rows: { top: number; height: number }[],
  from: number,
  distance: number,
): number {
  const top = rows[from].top + distance;
  const bottom = top + rows[from].height;
  const middle = (row: { top: number; height: number }) => row.top + row.height / 2;
  const passedBelow = rows.slice(from + 1).filter((row) => bottom > middle(row)).length;
  const passedAbove = rows.slice(0, from).filter((row) => top < middle(row)).length;
  return from + passedBelow - passedAbove;
}

const blankDaysAt = ({ location }: DayDraft, count: number): DayDraft[] =>
  Array.from({ length: count }, () => ({ location, title: '', notes: '', isDeparture: false }));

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
