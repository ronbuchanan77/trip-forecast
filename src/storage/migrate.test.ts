import { openNodeDatabase } from '@/testing/nodeDatabase';

import { migrate } from './migrate';

const createPlaces = 'CREATE TABLE place (name TEXT)';
const addCountry = "ALTER TABLE place ADD COLUMN country TEXT NOT NULL DEFAULT 'unknown'";

test('an app update applies only the new changes and keeps existing data', () => {
  const db = openNodeDatabase(':memory:');
  migrate(db, [createPlaces]);
  db.runSync('INSERT INTO place VALUES (?)', ['Rome']);

  migrate(db, [createPlaces, addCountry]);

  expect(db.getAllSync('SELECT * FROM place', [])).toEqual([{ name: 'Rome', country: 'unknown' }]);
});

test('a failed update leaves the data as it was and can be retried', () => {
  const db = openNodeDatabase(':memory:');
  migrate(db, [createPlaces]);
  db.runSync('INSERT INTO place VALUES (?)', ['Rome']);

  expect(() => migrate(db, [createPlaces, 'DELETE FROM place; NOT VALID SQL'])).toThrow();
  expect(db.getAllSync('SELECT * FROM place', [])).toEqual([{ name: 'Rome' }]);

  migrate(db, [createPlaces, addCountry]);
  expect(db.getAllSync('SELECT * FROM place', [])).toEqual([{ name: 'Rome', country: 'unknown' }]);
});

test('data saved by a newer version of the app is refused, not changed', () => {
  const db = openNodeDatabase(':memory:');
  migrate(db, [createPlaces, addCountry]);

  expect(() => migrate(db, [createPlaces])).toThrow('newer version');
});
