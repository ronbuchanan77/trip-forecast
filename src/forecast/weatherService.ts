import type { Location } from '@/itinerary/location';
import type { SavedForecast, SavedTypical, WeatherStore } from '@/storage/weatherStore';

import { type CalendarDate } from '@/itinerary/calendarDate';
import { fetchTypical } from '@/typical/typical';

import { todayAt } from './availability';
import { fetchForecast, type ProviderOutcome } from './fetchForecast';
import type { GetJson, Provider } from './source';

export interface ForecastView extends SavedForecast {
  /** `failed` means the last refresh found nothing new; any saved forecast is still here. */
  status: 'idle' | 'loading' | 'failed';
}

export interface ProviderResult {
  outcome: ProviderOutcome;
  at: number;
}

export interface WeatherService {
  /** Everything known about a location's forecast. The same object until something changes. */
  view(locationId: number): ForecastView;
  /** Fetches and saves a new forecast. Never throws: failures appear in the view's status. */
  refresh(location: Location): Promise<void>;
  /** How each provider did last time it was asked, since the app was opened. */
  providerResults(): Record<string, ProviderResult>;
  /** Averages of past years, by date. The same object until something changes. */
  typical(locationId: number): SavedTypical;
  /** Fetches averages for any of these dates that have none saved. Never throws. */
  loadTypical(location: Location, dates: CalendarDate[]): Promise<void>;
  subscribe(listener: () => void): () => void;
}

interface Dependencies {
  store: WeatherStore;
  providers: Record<string, Provider>;
  getJson: GetJson;
  now: () => number;
}

export function createWeatherService({ store, providers, getJson, now }: Dependencies): WeatherService {
  const running = new Map<number, Promise<void>>();
  const loadingTypical = new Set<number>();
  const statuses = new Map<number, ForecastView['status']>();
  const views = new Map<number, { saved: SavedForecast; view: ForecastView }>();
  let results: Record<string, ProviderResult> = {};
  const listeners = new Set<() => void>();
  const announce = () => listeners.forEach((listener) => listener());

  async function fetchAndSave(location: Location) {
    try {
      const forecast = await fetchForecast(location, providers, getJson);
      results = {
        ...results,
        ...Object.fromEntries(
          Object.entries(forecast.providers).map(([name, outcome]) => [name, { outcome, at: now() }]),
        ),
      };
      statuses.set(location.id, forecast.days ? 'idle' : 'failed');
      if (forecast.days) store.save(location.id, forecast.days, now());
    } catch {
      statuses.set(location.id, 'failed');
    } finally {
      running.delete(location.id);
      announce();
    }
  }

  return {
    view(locationId) {
      const saved = store.forecast(locationId);
      const status = statuses.get(locationId) ?? 'idle';
      const known = views.get(locationId);
      if (known?.saved === saved && known.view.status === status) return known.view;
      const view = { ...saved, status };
      views.set(locationId, { saved, view });
      return view;
    },
    refresh(location) {
      const already = running.get(location.id);
      if (already) return already;
      const refreshing = fetchAndSave(location);
      running.set(location.id, refreshing);
      statuses.set(location.id, 'loading');
      announce();
      return refreshing;
    },
    providerResults: () => results,
    typical: store.typical,
    async loadTypical(location, dates) {
      const missing = dates.filter((date) => !store.typical(location.id)[date]);
      if (missing.length === 0 || loadingTypical.has(location.id)) return;
      loadingTypical.add(location.id);
      try {
        const today = todayAt(location.timeZone, new Date(now()));
        store.saveTypical(location.id, await fetchTypical(location, missing, today, getJson));
        announce();
      } catch {
        // Optional extra: the day still says that there is no forecast yet.
      } finally {
        loadingTypical.delete(location.id);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
