import { addDays, type CalendarDate, calendarDate } from '@/itinerary/calendarDate';
import type { Place } from '@/itinerary/location';
import type { DayDraft, Trip } from '@/itinerary/trip';

/** A trip that is not saved yet. */
export interface TripDraft {
  name: string;
  startDate: CalendarDate;
  days: DayDraft[];
}

/** Why a file cannot be imported, in words for the user. */
export class TripFileError extends Error {}

const APP = 'trip-forecast';
const VERSION = 1;

// Far beyond anything typed by hand: these only stop broken files.
const LONGEST_NAME = 10_000;
const LONGEST_NOTES = 1_000_000;

/** Every trip as text for a file. Details are listed one by one so nothing else can slip in. */
export function writeTripFile(trips: Trip[]): string {
  const contents = {
    app: APP,
    version: VERSION,
    trips: trips.map(({ name, startDate, days }) => ({
      name,
      startDate,
      days: days.map(({ location, title, notes, isDeparture }) => ({
        place: {
          name: location.name,
          region: location.region,
          country: location.country,
          latitude: location.latitude,
          longitude: location.longitude,
          timeZone: location.timeZone,
        },
        title,
        notes,
        isDeparture,
      })),
    })),
  };
  return JSON.stringify(contents, null, 2);
}

/** Checks a whole file and returns its trips. Throws a TripFileError if anything is wrong. */
export function readTripFile(text: string): TripDraft[] {
  let contents: unknown;
  try {
    contents = JSON.parse(text);
  } catch {
    throw new TripFileError(
      'This file cannot be read. It may be damaged, or not a Trip Forecast file.',
    );
  }
  if (!isObject(contents) || contents.app !== APP) {
    throw new TripFileError('This is not a Trip Forecast file.');
  }
  if (typeof contents.version === 'number' && contents.version > VERSION) {
    throw new TripFileError(
      'This file was made by a newer version of the app. Update the app, then try again.',
    );
  }
  check(contents.version === VERSION);
  return list(contents.trips).map(readTrip);
}

function readTrip(trip: unknown): TripDraft {
  check(isObject(trip));
  const startDate = realDate(trip.startDate);
  const days = list(trip.days).map(readDay);
  check(isRealDate(addDays(startDate, days.length)));
  return { name: filledText(trip.name), startDate, days };
}

function readDay(day: unknown): DayDraft {
  check(isObject(day));
  check(typeof day.isDeparture === 'boolean');
  return {
    location: readPlace(day.place),
    title: textUpTo(LONGEST_NAME, day.title),
    notes: textUpTo(LONGEST_NOTES, day.notes),
    isDeparture: day.isDeparture,
  };
}

function readPlace(place: unknown): Place {
  check(isObject(place));
  return {
    name: filledText(place.name),
    region: place.region === null ? null : textUpTo(LONGEST_NAME, place.region),
    country: textUpTo(LONGEST_NAME, place.country), // empty for places such as Hong Kong
    latitude: numberWithin(90, place.latitude),
    longitude: numberWithin(180, place.longitude),
    timeZone: knownTimeZone(place.timeZone),
  };
}

function check(ok: boolean): asserts ok {
  if (!ok) throw new TripFileError('This file is damaged, so nothing was imported.');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function list(value: unknown): unknown[] {
  check(Array.isArray(value));
  return value;
}

function textUpTo(longest: number, value: unknown): string {
  check(typeof value === 'string' && value.length <= longest);
  return value;
}

function filledText(value: unknown): string {
  const text = textUpTo(LONGEST_NAME, value);
  check(text.trim() !== '');
  return text;
}

function numberWithin(limit: number, value: unknown): number {
  check(typeof value === 'number' && Math.abs(value) <= limit);
  return value;
}

function realDate(value: unknown): CalendarDate {
  check(typeof value === 'string' && isRealDate(value));
  return value;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return calendarDate(year, month, day) === value;
}

function knownTimeZone(value: unknown): string {
  const timeZone = filledText(value);
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    check(false);
  }
  return timeZone;
}
