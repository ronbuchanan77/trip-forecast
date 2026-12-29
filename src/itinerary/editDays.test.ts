import type { CalendarDate } from './calendarDate';
import {
  changeStartDate,
  deleteDay,
  dropPosition,
  insertDayAfter,
  insertDayBeforeFirst,
  moveDay,
  previewChange,
} from './editDays';
import type { Day } from './trip';

const day = (id: number, name: string, title = ''): Day => ({
  id,
  location: {
    id,
    name,
    region: null,
    country: 'Italy',
    latitude: id,
    longitude: 0,
    timeZone: 'Europe/Rome',
  },
  title,
  notes: title && `${title} notes`,
  isDeparture: false,
});

const trip = (startDate: CalendarDate = '2027-06-01') => ({
  startDate,
  days: [
    day(1, 'Rome', 'Arrive'),
    day(2, 'Rome'),
    day(3, 'Siena', 'Tour'),
    day(4, 'Florence'),
    day(5, 'Venice'),
  ],
});
const names = (itinerary: { days: { location: { name: string } }[] }) =>
  itinerary.days.map(({ location }) => location.name);

test('inserting after day 3 copies its place, with a blank title and notes', () => {
  const result = insertDayAfter(trip(), 2);

  expect(names(result)).toEqual(['Rome', 'Rome', 'Siena', 'Siena', 'Florence', 'Venice']);
  expect(result.days[3]).toMatchObject({ title: '', notes: '' });
  expect(result.days[3].id).toBeUndefined();
  expect(result.startDate).toBe('2027-06-01');
});

test('inserting before day 1 copies its place and keeps the start date', () => {
  const result = insertDayBeforeFirst(trip());
  expect(names(result)).toEqual(['Rome', 'Rome', 'Rome', 'Siena', 'Florence', 'Venice']);
  expect(result.days[0]).toMatchObject({ title: '', notes: '' });
  expect(result.days[1]).toMatchObject({ id: 1, title: 'Arrive' });
  expect(result.startDate).toBe('2027-06-01');
});

test('deleting day 1 keeps the start date, so the rest move earlier', () => {
  const result = deleteDay(trip(), 0);
  expect(result.startDate).toBe('2027-06-01');
  expect(result.days.map(({ id }) => id)).toEqual([2, 3, 4, 5]);
});

const moves = (preview: ReturnType<typeof previewChange>) =>
  preview.moved.map(({ day, from, to }) => `${day.location.name} ${from} > ${to}`);

test('the preview of an insert shows which days move, and the old and new end dates', () => {
  const preview = previewChange(trip(), insertDayAfter(trip(), 2));

  expect(preview).toMatchObject({ oldEnd: '2027-06-05', newEnd: '2027-06-06' });
  expect(moves(preview)).toEqual([
    'Florence 2027-06-04 > 2027-06-05',
    'Venice 2027-06-05 > 2027-06-06',
  ]);
});

test.each([
  // [trip starts, new end, Florence moves, Venice moves]
  ['month end', '2027-06-27', '2027-07-02', 'Florence 2027-06-30 > 2027-07-01', 'Venice 2027-07-01 > 2027-07-02'],
  ['year end', '2027-12-28', '2028-01-02', 'Florence 2027-12-31 > 2028-01-01', 'Venice 2028-01-01 > 2028-01-02'],
  ['February 29', '2028-02-25', '2028-03-01', 'Florence 2028-02-28 > 2028-02-29', 'Venice 2028-02-29 > 2028-03-01'],
  ['no February 29', '2027-02-25', '2027-03-02', 'Florence 2027-02-28 > 2027-03-01', 'Venice 2027-03-01 > 2027-03-02'],
  ['clocks forward', '2027-03-11', '2027-03-16', 'Florence 2027-03-14 > 2027-03-15', 'Venice 2027-03-15 > 2027-03-16'],
  ['clocks back', '2027-11-04', '2027-11-09', 'Florence 2027-11-07 > 2027-11-08', 'Venice 2027-11-08 > 2027-11-09'],
])('an insert after day 3 shifts correctly across %s', (_, start, newEnd, florence, venice) => {
  const preview = previewChange(trip(start), insertDayAfter(trip(start), 2));
  expect(preview.newEnd).toBe(newEnd);
  expect(moves(preview)).toEqual([florence, venice]);
});

test('the preview of deleting day 1 shows every other day moving earlier', () => {
  const preview = previewChange(trip(), deleteDay(trip(), 0));
  expect(preview).toMatchObject({ oldEnd: '2027-06-05', newEnd: '2027-06-04' });
  expect(moves(preview)).toEqual([
    'Rome 2027-06-02 > 2027-06-01',
    'Siena 2027-06-03 > 2027-06-02',
    'Florence 2027-06-04 > 2027-06-03',
    'Venice 2027-06-05 > 2027-06-04',
  ]);
});

test.each([
  ['a middle day later', 1, 3, [1, 3, 4, 2, 5]],
  ['the first day to last', 0, 4, [2, 3, 4, 5, 1]],
  ['the last day to first', 4, 0, [5, 1, 2, 3, 4]],
])('moving %s reorders the days and keeps the start date', (_, from, to, order) => {
  const before = trip();
  const result = moveDay(before, from, to);
  expect(result.days.map(({ id }) => id)).toEqual(order);
  expect(result.startDate).toBe('2027-06-01');
  expect(result.days[to]).toEqual(before.days[from]); // place, title and notes move with it
});

test.each([
  ['2027-12-30', '2028-01-03'],
  ['2028-02-26', '2028-03-01'],
  ['2027-02-26', '2027-03-02'],
])('moving the trip to start %s moves its end to %s', (startDate, end) => {
  const result = changeStartDate(trip(), startDate);
  expect(previewChange(trip(), result).newEnd).toBe(end);
  expect(result.days).toEqual(trip().days);
});

test.each([
  // Five rows, 100 tall each, spaced so that rows start every 110.
  ['a nudge stays put', 1, 40, 1],
  ['past half of the next row moves down one', 1, 70, 2],
  ['up past half moves up one', 1, -70, 0],
  ['far down stops at the last row', 1, 5000, 4],
  ['far up stops at the first row', 3, -5000, 0],
])('dragging: %s', (_, from, distance, to) => {
  const rows = [0, 110, 220, 330, 440].map((top) => ({ top, height: 100 }));
  expect(dropPosition(rows, from, distance)).toBe(to);
});

test('dragging works with rows of different heights', () => {
  const rows = [
    { top: 0, height: 60 },
    { top: 70, height: 200 },
    { top: 280, height: 60 },
  ];
  expect(dropPosition(rows, 0, 90)).toBe(0);
  expect(dropPosition(rows, 0, 160)).toBe(1);
  expect(dropPosition(rows, 0, 290)).toBe(2);
});

test.each([
  ['after day 3', () => insertDayAfter(trip(), 2, 3), [1, 2, 3, undefined, undefined, undefined, 4, 5]],
  ['after the last day', () => insertDayAfter(trip(), 4, 2), [1, 2, 3, 4, 5, undefined, undefined]],
  ['before day 1', () => insertDayBeforeFirst(trip(), 2), [undefined, undefined, 1, 2, 3, 4, 5]],
])('several days can be inserted at once %s', (_, insert, ids) => {
  expect(insert().days.map(({ id }) => id)).toEqual(ids);
});
