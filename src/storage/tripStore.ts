import type { Location, Place } from '@/itinerary/location';
import type { Day, DayDraft, Trip } from '@/itinerary/trip';

import { migrate } from './migrate';
import type { SqlDatabase } from './sqlDatabase';
import type { TripDraft } from './tripFile';

const MIGRATIONS = [
  `CREATE TABLE trip (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    startDate TEXT NOT NULL
  )`,
  `CREATE TABLE location (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    region TEXT,
    country TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    timeZone TEXT NOT NULL,
    UNIQUE (name, latitude, longitude)
  );
  CREATE TABLE day (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tripId INTEGER NOT NULL REFERENCES trip (id),
    position INTEGER NOT NULL,
    locationId INTEGER NOT NULL REFERENCES location (id),
    title TEXT NOT NULL,
    notes TEXT NOT NULL,
    isDeparture INTEGER NOT NULL,
    UNIQUE (tripId, position)
  )`,
];

export interface TripStore {
  /** Every trip, with its days in order. Returns the same array until something changes. */
  trips(): Trip[];
  createTrip(details: Omit<Trip, 'id' | 'days'>): Trip;
  /** Adds complete trips as new ones: all of them, or none if any fails. */
  addTrips(drafts: TripDraft[]): void;
  renameTrip(id: number, name: string): void;
  /**
   * Replaces a trip's start date and days in one step. Days that already have an id keep it,
   * and places not saved before are saved.
   */
  saveItinerary(tripId: number, itinerary: { startDate: string; days: DayDraft[] }): void;
  deleteTrip(id: number): void;
  /** Calls the listener after each change. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
}

export function openTripStore(db: SqlDatabase): TripStore {
  migrate(db, MIGRATIONS);

  const listeners = new Set<() => void>();
  let trips = readTrips(db);

  /** Makes all of a change or none of it, then tells subscribers. */
  function change<T>(work: () => T): T {
    db.execSync('BEGIN');
    let result: T;
    try {
      result = work();
      db.execSync('COMMIT');
    } catch (error) {
      db.execSync('ROLLBACK');
      throw error;
    }
    trips = readTrips(db);
    listeners.forEach((listener) => listener());
    return result;
  }

  return {
    trips: () => trips,
    createTrip: ({ name, startDate }) =>
      change(() => {
        return { id: insertTrip(db, name, startDate), name, startDate, days: [] };
      }),
    addTrips: (drafts) =>
      change(() => {
        for (const { name, startDate, days } of drafts) {
          insertDays(db, insertTrip(db, name, startDate), days);
        }
      }),
    renameTrip: (id, name) =>
      void change(() => db.runSync('UPDATE trip SET name = ? WHERE id = ?', [name, id])),
    saveItinerary: (tripId, { startDate, days }) =>
      change(() => {
        db.runSync('UPDATE trip SET startDate = ? WHERE id = ?', [startDate, tripId]);
        db.runSync('DELETE FROM day WHERE tripId = ?', [tripId]);
        insertDays(db, tripId, days);
      }),
    deleteTrip: (id) =>
      change(() => {
        db.runSync('DELETE FROM day WHERE tripId = ?', [id]);
        db.runSync('DELETE FROM trip WHERE id = ?', [id]);
      }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

function insertTrip(db: SqlDatabase, name: string, startDate: string): number {
  return db.runSync('INSERT INTO trip (name, startDate) VALUES (?, ?)', [name, startDate])
    .lastInsertRowId;
}

function insertDays(db: SqlDatabase, tripId: number, days: DayDraft[]) {
  days.forEach((day, position) => {
    db.runSync(
      `INSERT INTO day (id, tripId, position, locationId, title, notes, isDeparture)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        day.id ?? null,
        tripId,
        position,
        locationId(db, day.location),
        day.title,
        day.notes,
        day.isDeparture ? 1 : 0,
      ],
    );
  });
}

type DayRecord = Omit<Day, 'location' | 'isDeparture'> & {
  tripId: number;
  locationId: number;
  isDeparture: number;
};

function readTrips(db: SqlDatabase): Trip[] {
  const locations = new Map(
    db
      .getAllSync<Location>(
        'SELECT id, name, region, country, latitude, longitude, timeZone FROM location',
        [],
      )
      .map((location) => [location.id, location]),
  );
  const days = db.getAllSync<DayRecord>(
    'SELECT id, tripId, locationId, title, notes, isDeparture FROM day ORDER BY position',
    [],
  );
  return db
    .getAllSync<Omit<Trip, 'days'>>('SELECT id, name, startDate FROM trip ORDER BY id', [])
    .map((trip) => ({
      ...trip,
      days: days
        .filter(({ tripId }) => tripId === trip.id)
        .map(({ id, locationId, title, notes, isDeparture }) => ({
          id,
          location: locations.get(locationId)!,
          title,
          notes,
          isDeparture: isDeparture === 1,
        })),
    }));
}

/** The id of a place, saving it first if it is new. */
function locationId(db: SqlDatabase, place: Location | Place): number {
  if ('id' in place) return place.id;
  const { name, region, country, latitude, longitude, timeZone } = place;
  const [saved] = db.getAllSync<{ id: number }>(
    'SELECT id FROM location WHERE name = ? AND latitude = ? AND longitude = ?',
    [name, latitude, longitude],
  );
  if (saved) return saved.id;
  return db.runSync(
    `INSERT INTO location (name, region, country, latitude, longitude, timeZone)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, region, country, latitude, longitude, timeZone],
  ).lastInsertRowId;
}
