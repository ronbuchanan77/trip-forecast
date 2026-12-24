import { fetchForecast } from './fetchForecast';
import type { Provider, SourceForecast } from './source';
import { NO_DAY_WEATHER, NO_HOUR_WEATHER } from './weather';

const place = { latitude: 41.89, longitude: 12.51, timeZone: 'Europe/Rome' };
const noServer = async () => ({});

const source = (highs: Record<string, number>, temperatures: Record<string, number> = {}): SourceForecast => ({
  days: Object.fromEntries(
    Object.entries(highs).map(([date, high]) => [date, { ...NO_DAY_WEATHER, high, low: 0 }]),
  ),
  hours: Object.fromEntries(
    Object.entries(temperatures).map(([time, temperature]) => [time, { ...NO_HOUR_WEATHER, temperature }]),
  ),
});
const working = (...sources: SourceForecast[]): Provider => async () => sources;
const broken: Provider = async () => {
  throw new Error('down');
};

test('every source counts equally, whichever provider it came from', async () => {
  const { days } = await fetchForecast(
    place,
    { a: working(source({ '2027-06-01': 20 }), source({ '2027-06-01': 22 })), b: working(source({ '2027-06-01': 30 })) },
    noServer,
  );
  expect(days!['2027-06-01'].weather.high).toBe(22);
});

test('each date uses only the sources that reach it', async () => {
  const { days } = await fetchForecast(
    place,
    { a: working(source({ '2027-06-01': 20, '2027-06-02': 21 })), b: working(source({ '2027-06-01': 30 })) },
    noServer,
  );
  expect(days!['2027-06-01'].weather.high).toBe(25);
  expect(days!['2027-06-02'].weather.high).toBe(21);
});

test('hours are blended and listed in order under their own date', async () => {
  const { days } = await fetchForecast(
    place,
    {
      a: working(source({ '2027-06-01': 20 }, { '2027-06-01T10:00': 12, '2027-06-01T09:00': 10 })),
      b: working(source({ '2027-06-01': 20 }, { '2027-06-01T09:00': 14 })),
    },
    noServer,
  );
  expect(days!['2027-06-01'].hours.map(({ time, weather }) => [time, weather.temperature])).toEqual([
    ['2027-06-01T09:00', 12],
    ['2027-06-01T10:00', 12],
  ]);
});

test('if one provider fails, the rest still make a forecast, and the result says which failed', async () => {
  const forecast = await fetchForecast(
    place,
    { a: broken, b: working(source({ '2027-06-01': 20 })) },
    noServer,
  );
  expect(forecast.days!['2027-06-01'].weather.high).toBe(20);
  expect(forecast.providers).toEqual({ a: 'failed', b: 'ok' });
});

test('if every provider fails, there is no forecast to save', async () => {
  expect(await fetchForecast(place, { a: broken, b: broken }, noServer)).toEqual({
    days: null,
    providers: { a: 'failed', b: 'failed' },
  });
  expect((await fetchForecast(place, { a: working() }, noServer)).days).toBeNull();
});
