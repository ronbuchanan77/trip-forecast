import type { CalendarDate } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';

import type { DayWeather, HourWeather } from './weather';

export type ForecastPlace = Pick<Location, 'latitude' | 'longitude' | 'timeZone'>;

/** One source's forecast for one place. */
export interface SourceForecast {
  days: Record<CalendarDate, DayWeather>;
  /** Keyed by local time at the place, `YYYY-MM-DDTHH:00`. */
  hours: Record<string, HourWeather>;
}

/** Fetches an address and returns its JSON, or throws if anything goes wrong. */
export type GetJson = (url: string) => Promise<unknown>;

/** A weather service. It may return several sources, such as different weather models. */
export type Provider = (place: ForecastPlace, getJson: GetJson) => Promise<SourceForecast[]>;
