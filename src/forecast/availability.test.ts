import { forecastState, todayAt } from './availability';
import { NO_DAY_WEATHER } from './weather';

const today = '2027-05-20';
const saved = { ...NO_DAY_WEATHER, high: 24, low: 14 };

test.each([
  ['today is forecast day 1', '2027-05-20', false],
  ['day 10 has no early outlook label', '2027-05-29', false],
  ['day 11 is an early outlook', '2027-05-30', true],
  ['day 15 is the last forecast day', '2027-06-03', true],
])('%s', (_, date, early) => {
  expect(forecastState({ date, today, saved })).toEqual({ kind: 'forecast', weather: saved, early });
});

test('past the horizon there is no forecast yet, and it says when to expect one', () => {
  expect(forecastState({ date: '2027-06-18', today, saved: null })).toEqual({
    kind: 'tooEarly',
    expected: '2027-06-04',
  });
  expect(forecastState({ date: '2027-06-04', today, saved: null })).toEqual({
    kind: 'tooEarly',
    expected: '2027-05-21',
  });
});

test('within the horizon with nothing saved, the forecast is unavailable', () => {
  expect(forecastState({ date: '2027-05-25', today, saved: null })).toEqual({ kind: 'unavailable' });
});

test('a forecast without both a high and a low is not usable', () => {
  const highOnly = { ...saved, low: null };
  expect(forecastState({ date: '2027-05-25', today, saved: highOnly })).toEqual({ kind: 'unavailable' });
});

test('a past day keeps its last saved forecast, or says none was saved', () => {
  expect(forecastState({ date: '2027-05-19', today, saved })).toEqual({ kind: 'past', weather: saved });
  expect(forecastState({ date: '2027-05-19', today, saved: null })).toEqual({ kind: 'past', weather: null });
});

test('today is judged at the location, not on the phone', () => {
  const now = new Date('2027-05-20T23:30:00Z');
  expect(todayAt('America/Los_Angeles', now)).toBe('2027-05-20');
  expect(todayAt('Asia/Tokyo', now)).toBe('2027-05-21');
  expect(todayAt('Pacific/Kiritimati', now)).toBe('2027-05-21');
});
