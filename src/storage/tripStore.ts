import type { Trip } from '@/itinerary/trip';

import { migrate } from './migrate';
import type { SqlDatabase } from './sqlDatabase';

const MIGRATIONS = [
  `CREATE TABLE trip (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    startDate TEXT NOT NULL
  )`,
];

export interface TripStore {
  /** Every trip. Returns the same array until something changes. */
  trips(): Trip[];
  createTrip(details: Omit<Trip, 'id'>): Trip;
  renameTrip(id: number, name: string): void;
  deleteTrip(id: number): void;
  /** Calls the listener after each change. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
}

export function openTripStore(db: SqlDatabase): TripStore {
  migrate(db, MIGRATIONS);

  const listeners = new Set<() => void>();
  const readTrips = () =>
    db.getAllSync<Trip>('SELECT id, name, startDate FROM trip ORDER BY id', []);
  let trips = readTrips();

  function write(sql: string, params: (string | number)[]) {
    const result = db.runSync(sql, params);
    trips = readTrips();
    listeners.forEach((listener) => listener());
    return result;
  }

  return {
    trips: () => trips,
    createTrip: (details) => {
      const { lastInsertRowId } = write('INSERT INTO trip (name, startDate) VALUES (?, ?)', [
        details.name,
        details.startDate,
      ]);
      return { id: lastInsertRowId, ...details };
    },
    renameTrip: (id, name) => void write('UPDATE trip SET name = ? WHERE id = ?', [name, id]),
    deleteTrip: (id) => void write('DELETE FROM trip WHERE id = ?', [id]),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
