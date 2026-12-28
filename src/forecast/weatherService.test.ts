import { openWeatherStore } from '@/storage/weatherStore';
import { openNodeDatabase } from '@/testing/nodeDatabase';

import type { Provider } from './source';
import { NO_DAY_WEATHER } from './weather';
import { createWeatherService } from './weatherService';

const rome = { id: 1, name: 'Rome', region: 'Lazio', country: 'Italy', latitude: 41.89, longitude: 12.51, timeZone: 'Europe/Rome' };

function setUp(provider: Provider) {
  const calls = jest.fn(provider);
  const service = createWeatherService({
    store: openWeatherStore(openNodeDatabase(':memory:')),
    providers: { test: calls },
    getJson: async () => ({}),
    now: () => 5000,
  });
  return { service, calls };
}

const works: Provider = async () => [
  { days: { '2027-06-01': { ...NO_DAY_WEATHER, high: 28, low: 17 } }, hours: {} },
];
const fails: Provider = async () => {
  throw new Error('down');
};

test('a refresh saves the forecast and when it was fetched', async () => {
  const { service } = setUp(works);
  const refreshing = service.refresh(rome);
  expect(service.view(rome.id).status).toBe('loading');

  await refreshing;
  expect(service.view(rome.id)).toMatchObject({ status: 'idle', fetchedAt: 5000 });
  expect(service.view(rome.id).days['2027-06-01'].weather.high).toBe(28);
});

test('a second refresh while one is running shares it', async () => {
  const { service, calls } = setUp(works);
  await Promise.all([service.refresh(rome), service.refresh(rome)]);
  expect(calls).toHaveBeenCalledTimes(1);

  await service.refresh(rome);
  expect(calls).toHaveBeenCalledTimes(2);
});

test('a failed refresh keeps the saved forecast and its original time', async () => {
  let provider = works;
  const { service } = setUp((place, getJson) => provider(place, getJson));
  await service.refresh(rome);
  const saved = service.view(rome.id);

  provider = fails;
  await service.refresh(rome);

  expect(service.view(rome.id)).toEqual({ ...saved, status: 'failed' });
});

/** Past weather for whatever date range Open-Meteo's archive is asked for. */
function pastWeather(url: string) {
  const query = new URL(url).searchParams;
  const from = Date.parse(query.get('start_date')!);
  const to = Date.parse(query.get('end_date')!);
  const time = Array.from({ length: (to - from) / 86_400_000 + 1 }, (_, index) =>
    new Date(from + index * 86_400_000).toISOString().slice(0, 10),
  );
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => 25),
      temperature_2m_min: time.map(() => 15),
      precipitation_sum: time.map(() => 0),
    },
  };
}

// Known gap: typical weather is saved with no time, so it is never asked for again. Spec: it is
// reused for a year. This test is marked `failing` until that is built; then remove the marker.
test.failing('typical weather is reused for a year, then asked for again', async () => {
  let clock = Date.parse('2027-05-20T12:00:00Z');
  const requests: string[] = [];
  const service = createWeatherService({
    store: openWeatherStore(openNodeDatabase(':memory:')),
    providers: { test: async () => [] },
    getJson: async (url) => (requests.push(url), pastWeather(url)),
    now: () => clock,
  });

  await service.loadTypical(rome, ['2027-06-18']);
  const asked = requests.length;
  expect(service.typical(rome.id)['2027-06-18']).toBeDefined();

  clock += 364 * 86_400_000;
  await service.loadTypical(rome, ['2027-06-18']);
  expect(requests.length).toBe(asked);

  clock += 2 * 86_400_000;
  await service.loadTypical(rome, ['2027-06-18']);
  expect(requests.length).toBeGreaterThan(asked);
});
