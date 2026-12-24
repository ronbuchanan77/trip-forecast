import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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

test('a created trip is still there after a restart', () => {
  openStore().createTrip({ name: 'Italy', startDate: '2027-06-01' });

  expect(openStore().trips()).toEqual([
    { id: expect.any(Number), name: 'Italy', startDate: '2027-06-01' },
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
