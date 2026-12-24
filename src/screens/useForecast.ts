import { useSyncExternalStore } from 'react';

import { type ForecastState, forecastState, todayAt } from '@/forecast/availability';
import type { CalendarDate } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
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
  const service = useWeatherService();
  useToday(); // re-render when the date changes
  const view = useSyncExternalStore(service.subscribe, () => service.view(location.id));
  const typical = useSyncExternalStore(service.subscribe, () => service.typical(location.id));
  const state = forecastState({
    date,
    today: todayAt(location.timeZone, new Date()),
    saved: view.days[date]?.weather ?? null,
  });
  if (state.kind === 'tooEarly') return { ...state, typical: typical[date] ?? null };
  return state.kind === 'unavailable' && view.status === 'loading' ? { kind: 'loading' } : state;
}

/** The saved hourly forecast for one day, in time order. */
export function useHours(location: Location, date: CalendarDate) {
  const service = useWeatherService();
  const view = useSyncExternalStore(service.subscribe, () => service.view(location.id));
  return view.days[date]?.hours ?? [];
}
