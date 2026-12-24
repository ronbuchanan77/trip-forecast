import type { Place } from './location';
import { addStay } from './stay';

const place = (name: string): Place => ({
  name,
  region: null,
  country: 'Italy',
  latitude: 0,
  longitude: 0,
  timeZone: 'Europe/Rome',
});
const rome = place('Rome');
const florence = place('Florence');
const names = (days: { location: Place }[]) => days.map((day) => day.location.name);

test('a stay adds one day per night, plus a departure day', () => {
  const days = addStay([], { place: rome, nights: 4, departureDay: true });
  expect(names(days)).toEqual(['Rome', 'Rome', 'Rome', 'Rome', 'Rome']);
});

test('the departure day can be left out', () => {
  const days = addStay([], { place: rome, nights: 4, departureDay: false });
  expect(names(days)).toEqual(['Rome', 'Rome', 'Rome', 'Rome']);
});

test('the next stay takes over the last departure day, keeping its title and notes', () => {
  const days = addStay([], { place: rome, nights: 2, departureDay: true });
  days[2] = { ...days[2], id: 7, title: 'Train north', notes: '9:15 from Termini' };

  const result = addStay(days, { place: florence, nights: 2, departureDay: true });

  expect(names(result)).toEqual(['Rome', 'Rome', 'Florence', 'Florence', 'Florence']);
  expect(result[2]).toMatchObject({ id: 7, title: 'Train north', notes: '9:15 from Termini' });
  expect(result.map((day) => day.isDeparture)).toEqual([false, false, false, false, true]);
});

test('without a departure day, the next stay follows on', () => {
  const days = addStay([], { place: rome, nights: 2, departureDay: false });
  const result = addStay(days, { place: florence, nights: 1, departureDay: false });
  expect(names(result)).toEqual(['Rome', 'Rome', 'Florence']);
});
