import type { DayForecast } from '@/forecast/fetchForecast';
import { NO_DAY_WEATHER } from '@/forecast/weather';
import { openNodeDatabase } from '@/testing/nodeDatabase';

import { openWeatherStore } from './weatherStore';

const ROME = 1;
const FLORENCE = 2;
const day = (high: number): DayForecast => ({ weather: { ...NO_DAY_WEATHER, high, low: 0 }, hours: [] });

test('a saved forecast is still there after a restart, for its own location only', () => {
  const db = openNodeDatabase(':memory:');
  openWeatherStore(db).save(ROME, { '2027-06-01': day(28) }, 1000);

  const reopened = openWeatherStore(db);
  expect(reopened.forecast(ROME)).toEqual({ days: { '2027-06-01': day(28) }, fetchedAt: 1000 });
  expect(reopened.forecast(FLORENCE)).toEqual({ days: {}, fetchedAt: null });
});

test('a newer forecast replaces matching dates and keeps days that have passed', () => {
  const store = openWeatherStore(openNodeDatabase(':memory:'));
  store.save(ROME, { '2027-06-01': day(28), '2027-06-02': day(20) }, 1000);
  store.save(ROME, { '2027-06-02': day(25) }, 2000);

  expect(store.forecast(ROME)).toEqual({
    days: { '2027-06-01': day(28), '2027-06-02': day(25) },
    fetchedAt: 2000,
  });
});

test('subscribers hear about new forecasts, and nothing changes in between', () => {
  const store = openWeatherStore(openNodeDatabase(':memory:'));
  const listener = jest.fn();
  store.subscribe(listener);
  const before = store.forecast(ROME);
  expect(store.forecast(ROME)).toBe(before);

  store.save(ROME, { '2027-06-01': day(28) }, 1000);
  expect(listener).toHaveBeenCalledTimes(1);
  expect(store.forecast(ROME)).not.toBe(before);
});

test('typical weather is kept apart from forecasts and survives a restart', () => {
  const db = openNodeDatabase(':memory:');
  const typical = { high: 28, low: 17, rainShare: 0.2, firstYear: 2017, lastYear: 2026 };
  openWeatherStore(db).saveTypical(ROME, { '2027-06-18': typical });

  const reopened = openWeatherStore(db);
  expect(reopened.typical(ROME)).toEqual({ '2027-06-18': typical });
  expect(reopened.typical(FLORENCE)).toEqual({});
  expect(reopened.forecast(ROME)).toEqual({ days: {}, fetchedAt: null });
});
