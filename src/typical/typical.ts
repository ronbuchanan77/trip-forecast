import type { ForecastPlace, GetJson } from '@/forecast/source';
import { type CalendarDate, calendarDate, daysBetween } from '@/itinerary/calendarDate';

/** Averages of past years' recorded weather. Not a forecast, and never blended with one. */
export interface TypicalWeather {
  /** °C */
  high: number;
  low: number;
  /** Share of days with at least 1 mm of rain, 0–1. */
  rainShare: number | null;
  firstYear: number;
  lastYear: number;
}

const YEARS = 10;
const DAYS_EITHER_SIDE = 3;
/** Records arrive about 5 days late. */
const RECORDS_DELAY_DAYS = 7;
const WET_DAY_MM = 1;
const DAYS_PER_YEAR = 2 * DAYS_EITHER_SIDE + 1;
/** Fewer records than this would not be typical of anything. */
const FEWEST_RECORDS = (YEARS * DAYS_PER_YEAR) / 2;

interface PastDay {
  high: number | null;
  low: number | null;
  rain: number | null;
}

/**
 * Typical weather for each date at one place: the same week, averaged over the
 * last 10 years. Dates without enough records are left out.
 *
 * Asks for one short range per year, because unbroken years cost far more of
 * the free allowance.
 */
export async function fetchTypical(
  place: ForecastPlace,
  dates: CalendarDate[],
  today: CalendarDate,
  getJson: GetJson,
): Promise<Record<CalendarDate, TypicalWeather>> {
  if (dates.length === 0) return {};
  const [first, last] = [[...dates].sort()[0], [...dates].sort().at(-1)!];

  let latest = 0;
  while (daysBetween(weekAround(last, latest).to, today) < RECORDS_DELAY_DAYS) latest += 1;
  const yearsAgo = Array.from({ length: YEARS }, (_, index) => latest + YEARS - 1 - index);

  const records = new Map<CalendarDate, PastDay>();
  const replies = await Promise.all(
    yearsAgo.map((years) =>
      fetchPast(place, weekAround(first, years).from, weekAround(last, years).to, getJson),
    ),
  );
  replies.flat().forEach(([date, day]) => records.set(date, day));

  const typical: Record<CalendarDate, TypicalWeather> = {};
  for (const date of dates) {
    const days = yearsAgo.flatMap((years) =>
      weekAround(date, years).dates.flatMap((day) => records.get(day) ?? []),
    );
    if (days.filter((day) => day.high !== null && day.low !== null).length < FEWEST_RECORDS) continue;
    const high = average(days.map((day) => day.high));
    const low = average(days.map((day) => day.low));
    if (high === null || low === null) continue;
    const year = Number(date.slice(0, 4));
    typical[date] = {
      high,
      low,
      rainShare: average(days.map(({ rain }) => (rain === null ? null : Number(rain >= WET_DAY_MM)))),
      firstYear: year - yearsAgo[0],
      lastYear: year - latest,
    };
  }
  return typical;
}

/** The days around the same calendar date in an earlier year. */
function weekAround(date: CalendarDate, yearsAgo: number) {
  const [year, month, day] = date.split('-').map(Number);
  const pastYear = year - yearsAgo;
  const lastOfMonth = Number(calendarDate(pastYear, month + 1, 0).slice(8));
  const middle = Math.min(day, lastOfMonth); // February 29 becomes February 28
  const dates = Array.from({ length: DAYS_PER_YEAR }, (_, index) =>
    calendarDate(pastYear, month, middle - DAYS_EITHER_SIDE + index),
  );
  return { dates, from: dates[0], to: dates[dates.length - 1] };
}

async function fetchPast(place: ForecastPlace, from: string, to: string, getJson: GetJson) {
  const query = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    timezone: place.timeZone,
    start_date: from,
    end_date: to,
    models: 'era5', // one dataset throughout, so the years are comparable
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
  });
  const { daily } = (await getJson(`https://archive-api.open-meteo.com/v1/archive?${query}`)) as {
    daily?: Record<string, (number | null)[]> & { time: CalendarDate[] };
  };
  if (!daily?.time) throw new Error('Open-Meteo sent no past weather');
  return daily.time.map((date, row): [CalendarDate, PastDay] => [
    date,
    {
      high: daily.temperature_2m_max?.[row] ?? null,
      low: daily.temperature_2m_min?.[row] ?? null,
      rain: daily.precipitation_sum?.[row] ?? null,
    },
  ]);
}

function average(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
}
