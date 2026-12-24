import type { Trip } from './trip';
import { arrangeTrips } from './tripList';

const location = {
  id: 1,
  name: 'Rome',
  region: null,
  country: 'Italy',
  latitude: 41.9,
  longitude: 12.5,
  timeZone: 'Europe/Rome',
};
const trip = (id: number, startDate: string, dayCount = 0): Trip => ({
  id,
  name: `Trip ${id}`,
  startDate,
  days: Array.from({ length: dayCount }, (_, i) => ({
    id: i,
    location,
    title: '',
    notes: '',
    isDeparture: false,
  })),
});
const ids = (entries: { trip: { id: number } }[]) => entries.map((entry) => entry.trip.id);

test('current and upcoming trips are listed soonest first', () => {
  const { upcoming } = arrangeTrips(
    [trip(1, '2027-08-01'), trip(2, '2027-06-01'), trip(3, '2027-07-01')],
    '2027-06-01',
  );
  expect(ids(upcoming)).toEqual([2, 3, 1]);
});

test('a trip moves to past the day after it ends, most recent first', () => {
  const { upcoming, past } = arrangeTrips(
    [trip(1, '2027-05-01'), trip(2, '2027-06-01'), trip(3, '2027-05-31')],
    '2027-06-01',
  );
  expect(ids(upcoming)).toEqual([2]);
  expect(ids(past)).toEqual([3, 1]);
});

test.each([
  ['2027-06-01', '2027-06-01', 'Starts today'],
  ['2027-06-01', '2027-06-02', 'Tomorrow'],
  ['2027-06-01', '2027-06-13', 'In 12 days'],
  ['2027-12-30', '2028-01-02', 'In 3 days'],
  ['2028-02-28', '2028-03-01', 'In 2 days'], // leap year
  ['2027-02-28', '2027-03-01', 'Tomorrow'], // not a leap year
  ['2027-03-13', '2027-03-15', 'In 2 days'], // US clocks go forward
  ['2027-11-06', '2027-11-08', 'In 2 days'], // US clocks go back
])('on %s, a trip starting %s says "%s"', (today, startDate, countdown) => {
  expect(arrangeTrips([trip(1, startDate)], today).upcoming[0].countdown).toBe(countdown);
});

test.each([
  ['2027-06-01', 'Starts today'],
  ['2027-06-03', 'Day 3 of 8'],
  ['2027-06-08', 'Day 8 of 8'],
])('on %s, an 8-day trip from June 1 says "%s"', (today, countdown) => {
  const { upcoming, past } = arrangeTrips([trip(1, '2027-06-01', 8)], today);
  expect(upcoming[0].countdown).toBe(countdown);
  expect(past).toEqual([]);
});

test('an 8-day trip from June 1 is past on June 9', () => {
  const { upcoming, past } = arrangeTrips([trip(1, '2027-06-01', 8)], '2027-06-09');
  expect(upcoming).toEqual([]);
  expect(ids(past)).toEqual([1]);
});

test('past trips are ordered by when they ended', () => {
  const { past } = arrangeTrips(
    [trip(1, '2027-05-01', 20), trip(2, '2027-05-05', 2)],
    '2027-06-09',
  );
  expect(ids(past)).toEqual([1, 2]);
});
