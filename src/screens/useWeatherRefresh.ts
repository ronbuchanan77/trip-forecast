import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { HORIZON_DAYS, todayAt } from '@/forecast/availability';
import type { WeatherService } from '@/forecast/weatherService';
import { type CalendarDate, daysBetween } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Stop } from '@/itinerary/tripDates';
import { useWeatherService } from '@/storage/WeatherProvider';

import { useToday } from './useToday';

const STALE_MS = 3 * 60 * 60 * 1000;

/**
 * Keeps the weather for these stops fresh: when they appear or change, and when the
 * user returns to the app. Past days and days too far ahead are never asked about.
 */
export function useWeatherRefresh(stops: Stop[]) {
  const service = useWeatherService();
  const today = useToday();
  const [refreshing, setRefreshing] = useState(false);
  const itinerary = stops.map(({ location, date }) => `${location.id} ${date}`).join();

  useEffect(() => {
    const update = () => void updateWeather(service, stops, isDue);
    update();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => appState.remove();
    // `itinerary` stands for `stops`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, itinerary, today]);

  async function refresh() {
    setRefreshing(true);
    await updateWeather(service, stops, () => true);
    setRefreshing(false);
  }

  const locations = byLocation(stops).filter(({ forecastable }) => forecastable.length > 0);
  // A string, so that it only changes when what is shown changes.
  const summary = useSyncExternalStore(service.subscribe, () => {
    const views = locations.map(({ location }) => service.view(location.id));
    const times = views.flatMap(({ fetchedAt }) => fetchedAt ?? []);
    const failed = views.some(({ status }) => status === 'failed');
    return JSON.stringify({ updatedAt: times.length ? Math.min(...times) : null, failed });
  });

  /** `updatedAt` is the oldest time when places differ. */
  return { refreshing, refresh, ...(JSON.parse(summary) as { updatedAt: number | null; failed: boolean }) };
}

function isDue(service: WeatherService, { location, forecastable }: LocationDates): boolean {
  const { days, fetchedAt } = service.view(location.id);
  const stale = fetchedAt === null || Date.now() - fetchedAt > STALE_MS;
  return stale || forecastable.some((date) => !days[date]);
}

/** Finishes when the forecasts are in. Past averages are an extra, so they arrive in their own time. */
async function updateWeather(service: WeatherService, stops: Stop[], wanted: typeof isDue) {
  const locations = byLocation(stops);
  locations.forEach(({ location, tooFar }) => void service.loadTypical(location, tooFar));
  await Promise.all(
    locations
      .filter((dates) => dates.forecastable.length > 0 && wanted(service, dates))
      .map(({ location }) => service.refresh(location)),
  );
}

interface LocationDates {
  location: Location;
  /** Dates that should have a forecast by now. */
  forecastable: CalendarDate[];
  tooFar: CalendarDate[];
}

function byLocation(stops: Stop[]): LocationDates[] {
  const groups = new Map<number, LocationDates>();
  for (const { location, date } of stops) {
    const group = groups.get(location.id) ?? { location, forecastable: [], tooFar: [] };
    groups.set(location.id, group);
    const daysAhead = daysBetween(todayAt(location.timeZone, new Date()), date);
    if (daysAhead >= HORIZON_DAYS) group.tooFar.push(date);
    else if (daysAhead >= 0) group.forecastable.push(date);
  }
  return [...groups.values()];
}
