import { useSyncExternalStore } from 'react';

import { type ForecastState, forecastState, todayAt } from '@/forecast/availability';
import type { WeatherService } from '@/forecast/weatherService';
import type { CalendarDate } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Stop } from '@/itinerary/tripDates';
import { useWeatherService } from '@/storage/WeatherProvider';
import type { TypicalWeather } from '@/typical/typical';

import { useToday } from './useToday';

/** What to show for one day: a forecast, or why there is none. */
export type DayForecastView =
  | Exclude<ForecastState, { kind: 'tooEarly' }>
  | { kind: 'loading' }
  /** `typical` is an average of past years, never a forecast. */
  | { kind: 'tooEarly'; expected: CalendarDate; typical: TypicalWeather | null };

export function useForecast(location: Location, date: CalendarDate): DayForecastView {
  return useForecasts([{ location, date }])[0];
}

/** What to show for each stop, kept up to date. */
export function useForecasts(stops: Stop[]): DayForecastView[] {
  const service = useWeatherService();
  useToday(); // re-render when the date changes
  // Compared as text, so that the screen only re-renders when what it shows changes.
  const views = useSyncExternalStore(service.subscribe, () =>
    JSON.stringify(stops.map((stop) => viewOf(service, stop))),
  );
  return JSON.parse(views);
}

function viewOf(service: WeatherService, { location, date }: Stop): DayForecastView {
  const { days, status } = service.view(location.id);
  const state = forecastState({
    date,
    today: todayAt(location.timeZone, new Date()),
    saved: days[date]?.weather ?? null,
  });
  if (state.kind === 'tooEarly') {
    return { ...state, typical: service.typical(location.id)[date] ?? null };
  }
  return state.kind === 'unavailable' && status === 'loading' ? { kind: 'loading' } : state;
}

/** The saved hourly forecast for one day, in time order. */
export function useHours(location: Location, date: CalendarDate) {
  const service = useWeatherService();
  const view = useSyncExternalStore(service.subscribe, () => service.view(location.id));
  return view.days[date]?.hours ?? [];
}
