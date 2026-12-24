import rome from './fixtures/visualCrossingRome.json';
import { fetchVisualCrossing } from './visualCrossing';

const place = { latitude: 41.89, longitude: 12.51, timeZone: 'Europe/Rome' };

/** Replies to every request with the same body, and records the addresses asked for. */
function fakeServer(body: unknown) {
  const urls: string[] = [];
  return { urls, getJson: async (url: string) => (urls.push(url), body) };
}

test('reads daily and hourly forecasts from a real reply', async () => {
  const [source] = await fetchVisualCrossing(place, fakeServer(rome).getJson);

  expect(Object.keys(source.days)).toHaveLength(8);
  expect(source.days['2026-12-25']).toMatchObject({
    high: 12.5,
    low: 5.2,
    feelsLike: 12.5,
    rainChance: 0,
    rainAmount: 0,
    wind: 13.3,
    humidity: 69.9,
    condition: 'partlyCloudy',
    uv: null,
    sunrise: null,
  });
  expect(source.days['2026-12-30'].condition).toBe('rain');
  expect(source.hours['2026-12-25T12:00']).toMatchObject({
    temperature: 10.9,
    wind: 5.6,
    humidity: 63.62,
    condition: 'partlyCloudy',
  });
});

// Asking for later dates returns past averages that are not marked as such.
test('asks only for the plain forecast, never for particular dates', async () => {
  const server = fakeServer(rome);
  await fetchVisualCrossing(place, server.getJson);
  expect(server.urls.map((url) => new URL(url).pathname)).toEqual([
    '/VisualCrossingWebServices/rest/services/timeline/41.89,12.51',
  ]);
});

test('values marked as past averages are thrown away', async () => {
  const day = { tempmax: 20, tempmin: 10 };
  const reply = {
    days: [
      { ...day, datetime: '2027-06-01', source: 'fcst' },
      { ...day, datetime: '2027-06-02', source: 'comb', hours: [
        { datetime: '09:00:00', temp: 15, source: 'obs' },
        { datetime: '10:00:00', temp: 16, source: 'stats' },
      ] },
      { ...day, datetime: '2027-06-03', source: 'stats' },
      { ...day, datetime: '2027-06-04', source: 'something new' },
    ],
  };
  const [source] = await fetchVisualCrossing(place, fakeServer(reply).getJson);
  expect(Object.keys(source.days)).toEqual(['2027-06-01', '2027-06-02']);
  expect(Object.keys(source.hours)).toEqual(['2027-06-02T09:00']);
});

test('a reply that is not a forecast is an error', async () => {
  await expect(fetchVisualCrossing(place, fakeServer({ message: 'busy' }).getJson)).rejects.toThrow();
});
