import type { DayForecast } from '@/forecast/fetchForecast';
import type { CalendarDate } from '@/itinerary/calendarDate';

import { migrate } from './migrate';
import type { SqlDatabase } from './sqlDatabase';

// Weather lives in its own database: it can always be fetched again, trips cannot.
const MIGRATIONS = [
  `CREATE TABLE forecast (
    locationId INTEGER NOT NULL,
    date TEXT NOT NULL,
    day TEXT NOT NULL,
    fetchedAt INTEGER NOT NULL,
    PRIMARY KEY (locationId, date)
  )`,
];

export interface SavedForecast {
  /** By date, never by itinerary day, so shifting a trip cannot show the wrong date's weather. */
  days: Record<CalendarDate, DayForecast>;
  /** When the newest forecast was fetched, in milliseconds. */
  fetchedAt: number | null;
}

export interface WeatherStore {
  /** Returns the same object until something changes for the location. */
  forecast(locationId: number): SavedForecast;
  save(locationId: number, days: Record<CalendarDate, DayForecast>, fetchedAt: number): void;
  /** Calls the listener after each change. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
}

export function openWeatherStore(db: SqlDatabase): WeatherStore {
  migrate(db, MIGRATIONS);

  const listeners = new Set<() => void>();
  const loaded = new Map<number, SavedForecast>();

  function read(locationId: number): SavedForecast {
    const rows = db.getAllSync<{ date: string; day: string; fetchedAt: number }>(
      'SELECT date, day, fetchedAt FROM forecast WHERE locationId = ? ORDER BY date',
      [locationId],
    );
    return {
      days: Object.fromEntries(rows.map(({ date, day }) => [date, JSON.parse(day)])),
      fetchedAt: rows.length ? Math.max(...rows.map(({ fetchedAt }) => fetchedAt)) : null,
    };
  }

  return {
    forecast(locationId) {
      const known = loaded.get(locationId) ?? read(locationId);
      loaded.set(locationId, known);
      return known;
    },
    save(locationId, days, fetchedAt) {
      db.execSync('BEGIN');
      try {
        for (const [date, day] of Object.entries(days)) {
          db.runSync(
            'INSERT OR REPLACE INTO forecast (locationId, date, day, fetchedAt) VALUES (?, ?, ?, ?)',
            [locationId, date, JSON.stringify(day), fetchedAt],
          );
        }
        db.execSync('COMMIT');
      } catch (error) {
        db.execSync('ROLLBACK');
        throw error;
      }
      loaded.delete(locationId);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
