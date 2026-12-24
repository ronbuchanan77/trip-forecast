import { useEffect, useSyncExternalStore } from 'react';

import { type ForecastState, forecastState, HORIZON_DAYS, todayAt } from '@/forecast/availability';
import { type CalendarDate, daysBetween } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import { useWeatherService } from '@/storage/WeatherProvider';

import { useToday } from './useToday';

/** What to show for one day: a forecast, or why there is none. */
export type DayForecastView = ForecastState | { kind: 'loading' };

export function useForecast(location: Location, date: CalendarDate): DayForecastView {
  const service = useWeatherService();
  useToday(); // re-render when the date changes
  const view = useSyncExternalStore(service.subscribe, () => service.view(location.id));
  const state = forecastState({
    date,
    today: todayAt(location.timeZone, new Date()),
    saved: view.days[date]?.weather ?? null,
  });
  return state.kind === 'unavailable' && view.status === 'loading' ? { kind: 'loading' } : state;
}

interface Stop {
  location: Location;
  date: CalendarDate;
}

/** Fetches forecasts for the stops that should have one but have none saved. */
export function useLoadForecasts(stops: Stop[]) {
  const service = useWeatherService();
  const today = useToday();
  const itinerary = stops.map(({ location, date }) => `${location.id} ${date}`).join();

  useEffect(() => {
    const missing = stops.filter(({ location, date }) => {
      const daysAhead = daysBetween(todayAt(location.timeZone, new Date()), date);
      const expected = daysAhead >= 0 && daysAhead < HORIZON_DAYS;
      return expected && !service.view(location.id).days[date];
    });
    new Map(missing.map(({ location }) => [location.id, location])).forEach(service.refresh);
    // `itinerary` stands for `stops`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, itinerary, today]);
}
