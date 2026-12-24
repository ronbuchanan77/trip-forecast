import type { DayForecast } from '@/forecast/fetchForecast';
import type { CalendarDate } from '@/itinerary/calendarDate';
import type { TypicalWeather } from '@/typical/typical';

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
  `CREATE TABLE typical (
    locationId INTEGER NOT NULL,
    date TEXT NOT NULL,
    weather TEXT NOT NULL,
    PRIMARY KEY (locationId, date)
  )`,
];

export interface SavedForecast {
  /** By date, never by itinerary day, so shifting a trip cannot show the wrong date's weather. */
  days: Record<CalendarDate, DayForecast>;
  /** When the newest forecast was fetched, in milliseconds. */
  fetchedAt: number | null;
}

export type SavedTypical = Record<CalendarDate, TypicalWeather>;

export interface WeatherStore {
  /** Returns the same object until something changes for the location. */
  forecast(locationId: number): SavedForecast;
  save(locationId: number, days: Record<CalendarDate, DayForecast>, fetchedAt: number): void;
  /** Averages of past years. Returns the same object until something changes for the location. */
  typical(locationId: number): SavedTypical;
  saveTypical(locationId: number, typical: SavedTypical): void;
  /** Calls the listener after each change. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
}

export function openWeatherStore(db: SqlDatabase): WeatherStore {
  migrate(db, MIGRATIONS);

  const listeners = new Set<() => void>();
  const loaded = new Map<number, SavedForecast>();
  const loadedTypical = new Map<number, SavedTypical>();

  /** Saves every row or none. */
  function saveAll<T>(rows: [string, T][], saveRow: (key: string, row: T) => void) {
    db.execSync('BEGIN');
    try {
      rows.forEach(([key, row]) => saveRow(key, row));
      db.execSync('COMMIT');
    } catch (error) {
      db.execSync('ROLLBACK');
      throw error;
    }
  }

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
      saveAll(Object.entries(days), (date, day) =>
        db.runSync(
          'INSERT OR REPLACE INTO forecast (locationId, date, day, fetchedAt) VALUES (?, ?, ?, ?)',
          [locationId, date, JSON.stringify(day), fetchedAt],
        ),
      );
      loaded.delete(locationId);
      listeners.forEach((listener) => listener());
    },
    typical(locationId) {
      const known =
        loadedTypical.get(locationId) ??
        Object.fromEntries(
          db
            .getAllSync<{ date: string; weather: string }>(
              'SELECT date, weather FROM typical WHERE locationId = ? ORDER BY date',
              [locationId],
            )
            .map(({ date, weather }) => [date, JSON.parse(weather)]),
        );
      loadedTypical.set(locationId, known);
      return known;
    },
    saveTypical(locationId, typical) {
      saveAll(Object.entries(typical), (date, weather) =>
        db.runSync('INSERT OR REPLACE INTO typical (locationId, date, weather) VALUES (?, ?, ?)', [
          locationId,
          date,
          JSON.stringify(weather),
        ]),
      );
      loadedTypical.delete(locationId);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
