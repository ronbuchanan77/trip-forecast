import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Place } from '@/itinerary/location';
import type { DayDraft } from '@/itinerary/trip';
import { openNodeDatabase } from '@/testing/nodeDatabase';

import { openTripStore } from './tripStore';

let folder: string;
let connections: { closeSync(): void }[];

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'trips-'));
  connections = [];
});

afterEach(() => {
  connections.forEach((connection) => connection.closeSync());
  rmSync(folder, { recursive: true });
});

function connect() {
  const db = openNodeDatabase(join(folder, 'trips.db'));
  connections.push(db);
  return db;
}

/** Opens the same file again, as an app restart does. */
const openStore = () => openTripStore(connect());

const rome: Place = {
  name: 'Rome',
  region: 'Lazio',
  country: 'Italy',
  latitude: 41.89,
  longitude: 12.48,
  timeZone: 'Europe/Rome',
};
const florence: Place = { ...rome, name: 'Florence', region: 'Tuscany', latitude: 43.77 };
const dayAt = (location: Place, title = ''): DayDraft => ({
  location,
  title,
  notes: '',
  isDeparture: false,
});

test('a created trip is still there after a restart', () => {
  openStore().createTrip({ name: 'Italy', startDate: '2027-06-01' });

  expect(openStore().trips()).toEqual([
    { id: expect.any(Number), name: 'Italy', startDate: '2027-06-01', days: [] },
  ]);
});

test('renaming a trip changes only that trip', () => {
  const store = openStore();
  const italy = store.createTrip({ name: 'Itly', startDate: '2027-06-01' });
  const japan = store.createTrip({ name: 'Japan', startDate: '2027-09-01' });

  store.renameTrip(italy.id, 'Italy');

  expect(openStore().trips()).toEqual([{ ...italy, name: 'Italy' }, japan]);
});

test('deleting a trip removes only that trip', () => {
  const store = openStore();
  const italy = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  const japan = store.createTrip({ name: 'Japan', startDate: '2027-09-01' });

  store.deleteTrip(italy.id);

  expect(openStore().trips()).toEqual([japan]);
});

test('subscribers hear about every change until they unsubscribe', () => {
  const store = openStore();
  const seen: string[][] = [];
  const unsubscribe = store.subscribe(() => seen.push(store.trips().map((trip) => trip.name)));

  const trip = store.createTrip({ name: 'Itly', startDate: '2027-06-01' });
  store.renameTrip(trip.id, 'Italy');
  store.deleteTrip(trip.id);
  unsubscribe();
  store.createTrip({ name: 'Japan', startDate: '2027-09-01' });

  expect(seen).toEqual([['Itly'], ['Italy'], []]);
});

test('the trips list is the same object until something changes', () => {
  const store = openStore();
  const before = store.trips();
  expect(store.trips()).toBe(before);

  store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  expect(store.trips()).not.toBe(before);
});

test('trips saved before trips had days still open', () => {
  const db = connect();
  db.execSync(`
    CREATE TABLE trip (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      startDate TEXT NOT NULL
    );
    INSERT INTO trip VALUES (5, 'Italy', '2027-06-01');
    PRAGMA user_version = 1;
  `);

  expect(openTripStore(db).trips()).toEqual([
    { id: 5, name: 'Italy', startDate: '2027-06-01', days: [] },
  ]);
});

test('an itinerary is saved in order and is still there after a restart', () => {
  const store = openStore();
  const { id } = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });

  store.saveItinerary(id, {
    startDate: '2027-06-02',
    days: [dayAt(rome, 'Arrive'), { ...dayAt(florence), notes: 'Uffizi', isDeparture: true }],
  });

  const [trip] = openStore().trips();
  expect(trip.startDate).toBe('2027-06-02');
  expect(trip.days).toEqual([
    {
      id: expect.any(Number),
      location: { id: expect.any(Number), ...rome },
      title: 'Arrive',
      notes: '',
      isDeparture: false,
    },
    {
      id: expect.any(Number),
      location: { id: expect.any(Number), ...florence },
      title: '',
      notes: 'Uffizi',
      isDeparture: true,
    },
  ]);
});

test('days in the same place share one location', () => {
  const store = openStore();
  const italy = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  const again = store.createTrip({ name: 'Italy again', startDate: '2028-06-01' });
  store.saveItinerary(italy.id, { startDate: '2027-06-01', days: [dayAt(rome), dayAt(rome)] });
  store.saveItinerary(again.id, { startDate: '2028-06-01', days: [dayAt({ ...rome })] });

  const ids = store.trips().flatMap((trip) => trip.days.map((day) => day.location.id));
  expect(new Set(ids).size).toBe(1);
});

test('putting back an earlier itinerary restores it exactly, including day ids', () => {
  const store = openStore();
  const { id } = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  store.saveItinerary(id, { startDate: '2027-06-01', days: [dayAt(rome, 'One'), dayAt(florence)] });
  const [before] = store.trips();

  store.saveItinerary(id, { startDate: '2027-07-01', days: [before.days[1]] });
  store.saveItinerary(id, before);

  expect(store.trips()).toEqual([before]);
});

test('an itinerary that cannot be saved changes nothing', () => {
  const store = openStore();
  const { id } = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  store.saveItinerary(id, { startDate: '2027-06-01', days: [dayAt(rome)] });
  const before = store.trips();
  const broken = { ...dayAt(florence), title: null as unknown as string };

  expect(() =>
    store.saveItinerary(id, { startDate: '2027-07-01', days: [dayAt(florence), broken] }),
  ).toThrow();

  expect(store.trips()).toEqual(before);
  expect(openStore().trips()).toEqual(before);
});

test('deleting a trip leaves the days of other trips', () => {
  const store = openStore();
  const italy = store.createTrip({ name: 'Italy', startDate: '2027-06-01' });
  const japan = store.createTrip({ name: 'Japan', startDate: '2027-09-01' });
  store.saveItinerary(italy.id, { startDate: '2027-06-01', days: [dayAt(rome)] });
  store.saveItinerary(japan.id, { startDate: '2027-09-01', days: [dayAt(florence)] });

  store.deleteTrip(italy.id);

  expect(openStore().trips().map((trip) => trip.days.length)).toEqual([1]);
});
