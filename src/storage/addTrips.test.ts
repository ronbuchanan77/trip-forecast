import { openNodeDatabase } from '@/testing/nodeDatabase';

import { openTripStore } from './tripStore';

const rome = {
  name: 'Rome',
  region: 'Lazio',
  country: 'Italy',
  latitude: 41.89,
  longitude: 12.48,
  timeZone: 'Europe/Rome',
};
const day = { location: rome, title: '', notes: 'Pack light', isDeparture: false };
const italy = { name: 'Italy', startDate: '2027-06-01', days: [day, { ...day, isDeparture: true }] };

test('added trips are new copies beside the existing ones', () => {
  const store = openTripStore(openNodeDatabase(':memory:'));
  store.addTrips([italy]);
  const [original] = store.trips();
  const listener = jest.fn();
  store.subscribe(listener);

  store.addTrips([italy, { ...italy, name: 'Spain', days: [] }]);

  const [first, copy, spain] = store.trips();
  expect(first).toEqual(original);
  expect(copy).toMatchObject(italy);
  expect(copy.id).not.toBe(first.id);
  expect(copy.days[0].id).not.toBe(first.days[0].id);
  expect(spain).toMatchObject({ name: 'Spain', days: [] });
  expect(listener).toHaveBeenCalledTimes(1);
});

test('if one trip cannot be saved, none are', () => {
  const store = openTripStore(openNodeDatabase(':memory:'));
  const broken = { ...italy, name: null as unknown as string };
  expect(() => store.addTrips([italy, broken])).toThrow();
  expect(store.trips()).toEqual([]);
});
