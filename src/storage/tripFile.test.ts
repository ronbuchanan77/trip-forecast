import type { Trip } from '@/itinerary/trip';

import { readTripFile, writeTripFile } from './tripFile';

const rome = {
  name: 'Rome',
  region: 'Lazio',
  country: 'Italy',
  latitude: 41.89,
  longitude: 12.48,
  timeZone: 'Europe/Rome',
};
const hongKong = { ...rome, name: 'Hong Kong', region: null, country: '', timeZone: 'Asia/Hong_Kong' };

const trips: Trip[] = [
  {
    id: 7,
    name: 'Italy “2027” 🇮🇹',
    startDate: '2028-02-29',
    days: [
      { id: 71, location: { id: 1, ...rome }, title: 'Arrive', notes: 'Train\nat 9:15', isDeparture: false },
      { id: 72, location: { id: 2, ...hongKong }, title: '', notes: '', isDeparture: true },
    ],
  },
  { id: 8, name: 'Not planned yet', startDate: '2027-01-01', days: [] },
];

/** The same trips, ready to add as new ones: no ids. */
const drafts = [
  {
    name: 'Italy “2027” 🇮🇹',
    startDate: '2028-02-29',
    days: [
      { location: rome, title: 'Arrive', notes: 'Train\nat 9:15', isDeparture: false },
      { location: hongKong, title: '', notes: '', isDeparture: true },
    ],
  },
  { name: 'Not planned yet', startDate: '2027-01-01', days: [] },
];

test('a written file reads back as the same trips, without their ids', () => {
  expect(readTripFile(writeTripFile(trips))).toEqual(drafts);
});

test('only trip details are written, whatever else is attached to a trip', () => {
  const day = { ...trips[0].days[0], forecast: 'private-extra' };
  const trip = { ...trips[0], days: [day], key: 'private-extra' };
  const text = writeTripFile([trip]);

  expect(text).not.toContain('private-extra');
  expect(JSON.parse(text)).toEqual({
    app: 'trip-forecast',
    version: 1,
    trips: [
      {
        name: 'Italy “2027” 🇮🇹',
        startDate: '2028-02-29',
        days: [{ place: rome, title: 'Arrive', notes: 'Train\nat 9:15', isDeparture: false }],
      },
    ],
  });
});

const file = (changes: object) => JSON.stringify({ ...JSON.parse(writeTripFile(trips)), ...changes });

test.each([
  ['', 'cannot be read'],
  [writeTripFile(trips).slice(0, -40), 'cannot be read'],
  ['[]', 'not a Trip Forecast file'],
  ['null', 'not a Trip Forecast file'],
  ['{"trips":[]}', 'not a Trip Forecast file'],
  [file({ version: 2 }), 'newer version'],
  [file({ version: 'one' }), 'damaged'],
  [file({ trips: undefined }), 'damaged'],
])('an unusable file is refused with a reason: %p', (text, reason) => {
  expect(() => readTripFile(text)).toThrow(reason);
});

const changedTrip = (change: object) => ({ ...JSON.parse(writeTripFile(trips)).trips[0], ...change });
const changedDay = (change: object) =>
  changedTrip({ days: [{ ...changedTrip({}).days[0], ...change }] });
const changedPlace = (change: object) => changedDay({ place: { ...rome, ...change } });

test.each([
  ['blank name', changedTrip({ name: '  ' })],
  ['name that is not text', changedTrip({ name: 5 })],
  ['enormous name', changedTrip({ name: 'x'.repeat(10_001) })],
  ['date that does not exist', changedTrip({ startDate: '2027-02-29' })],
  ['date with a time', changedTrip({ startDate: '2027-02-28T10:00' })],
  ['trip running past the last supported year', changedTrip({ startDate: '9999-12-31' })],
  ['days that are not a list', changedTrip({ days: {} })],
  ['missing trip', null],
  ['missing day', changedTrip({ days: [null] })],
  ['notes that are not text', changedDay({ notes: null })],
  ['departure that is not yes or no', changedDay({ isDeparture: 'yes' })],
  ['missing place', changedDay({ place: undefined })],
  ['blank place name', changedPlace({ name: '' })],
  ['region that is not text', changedPlace({ region: 4 })],
  ['latitude off the map', changedPlace({ latitude: 91 })],
  ['longitude off the map', changedPlace({ longitude: -181 })],
  ['longitude that is not a number', changedPlace({ longitude: '12' })],
  ['unknown time zone', changedPlace({ timeZone: 'Mars/Olympus' })],
])('one bad detail refuses the whole file: %s', (_, bad) => {
  expect(() => readTripFile(file({ trips: [drafts[1], bad] }))).toThrow('damaged');
});
