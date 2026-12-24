import { useEffect, useSyncExternalStore } from 'react';

import { type ForecastState, forecastState, HORIZON_DAYS, todayAt } from '@/forecast/availability';
import { type CalendarDate, daysBetween } from '@/itinerary/calendarDate';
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

/** Fetches what the stops are missing: a forecast, or typical weather for those too far ahead. */
export function useLoadForecasts(stops: Stop[]) {
  const service = useWeatherService();
  const today = useToday();
  const itinerary = stops.map(({ location, date }) => `${location.id} ${date}`).join();

  useEffect(() => {
    const locations = new Map(stops.map(({ location }) => [location.id, location]));
    for (const location of locations.values()) {
      const today = todayAt(location.timeZone, new Date());
      const dates = stops.filter((stop) => stop.location.id === location.id).map(({ date }) => date);
      const daysAhead = (date: CalendarDate) => daysBetween(today, date);

      const forecastable = dates.filter((date) => daysAhead(date) >= 0 && daysAhead(date) < HORIZON_DAYS);
      const { days } = service.view(location.id);
      if (forecastable.some((date) => !days[date])) void service.refresh(location);

      void service.loadTypical(location, dates.filter((date) => daysAhead(date) >= HORIZON_DAYS));
    }
    // `itinerary` stands for `stops`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, itinerary, today]);
}
