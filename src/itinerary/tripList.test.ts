import { arrangeTrips } from './tripList';

const trip = (id: number, startDate: string) => ({ id, name: `Trip ${id}`, startDate });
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
