import { type CalendarDate, calendarDate, daysBetween } from '@/itinerary/calendarDate';

import type { DayWeather } from './weather';

/** Days with a forecast, counting today. */
export const HORIZON_DAYS = 15;
const RELIABLE_DAYS = 10;

export type ForecastState =
  /** `early` means days 11 and later, which are likely to change. */
  | { kind: 'forecast'; weather: DayWeather; early: boolean }
  /** Too far ahead for any source. `expected` is the first day a forecast should exist. */
  | { kind: 'tooEarly'; expected: CalendarDate }
  /** A forecast should exist, but none could be loaded. */
  | { kind: 'unavailable' }
  /** `weather` is the last forecast saved before the day passed. */
  | { kind: 'past'; weather: DayWeather | null };

interface Question {
  date: CalendarDate;
  /** Today at the day's location, not on the phone. */
  today: CalendarDate;
  saved: DayWeather | null;
}

export function forecastState({ date, today, saved }: Question): ForecastState {
  const weather = saved && saved.high !== null && saved.low !== null ? saved : null;
  const daysAhead = daysBetween(today, date);
  if (daysAhead < 0) return { kind: 'past', weather };
  if (daysAhead >= HORIZON_DAYS) return { kind: 'tooEarly', expected: firstForecastDate(date) };
  if (!weather) return { kind: 'unavailable' };
  return { kind: 'forecast', weather, early: daysAhead >= RELIABLE_DAYS };
}

function firstForecastDate(date: CalendarDate): CalendarDate {
  const [year, month, day] = date.split('-').map(Number);
  return calendarDate(year, month, day - (HORIZON_DAYS - 1));
}

/** Today's date in a time zone such as "Europe/Rome". */
export function todayAt(timeZone: string, now: Date): CalendarDate {
  const [month, day, year] = now
    .toLocaleDateString('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .split('/')
    .map(Number);
  return calendarDate(year, month, day);
}
