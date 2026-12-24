import type { CalendarDate } from '@/itinerary/calendarDate';

import { blendDays, blendHours } from './blend';
import type { ForecastPlace, GetJson, Provider } from './source';
import type { DayWeather, HourWeather } from './weather';

export interface DayForecast {
  weather: DayWeather;
  /** In time order. `time` is local to the place, `YYYY-MM-DDTHH:00`. */
  hours: { time: string; weather: HourWeather }[];
}

export interface Forecast {
  days: Record<CalendarDate, DayForecast>;
  providers: Record<string, 'ok' | 'failed'>;
}

/** Asks every provider at once and blends what comes back. Throws only if nothing does. */
export async function fetchForecast(
  place: ForecastPlace,
  providers: Record<string, Provider>,
  getJson: GetJson,
): Promise<Forecast> {
  const names = Object.keys(providers);
  const results = await Promise.allSettled(names.map((name) => providers[name](place, getJson)));
  const replies = results.map((result) => (result.status === 'fulfilled' ? result.value : []));
  const sources = replies.flat();

  const days: Forecast['days'] = {};
  for (const [date, readings] of groupByKey(sources.map((source) => source.days))) {
    days[date] = { weather: blendDays(readings), hours: [] };
  }
  if (Object.keys(days).length === 0) throw new Error('No provider returned a forecast');

  for (const [time, readings] of groupByKey(sources.map((source) => source.hours))) {
    days[time.slice(0, 10)]?.hours.push({ time, weather: blendHours(readings) });
  }

  return {
    days,
    providers: Object.fromEntries(
      names.map((name, index) => [name, replies[index].length > 0 ? 'ok' : 'failed']),
    ),
  };
}

/** Collects the readings that share a date or time, in time order. */
function groupByKey<T>(tables: Record<string, T>[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const [key, reading] of tables.flatMap((table) => Object.entries(table))) {
    groups.set(key, [...(groups.get(key) ?? []), reading]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
