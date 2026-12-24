import { placeLabel } from '@/itinerary/location';

import { searchPlaces } from './placeSearch';

// Trimmed from real replies.
const springfield = {
  results: [
    { id: 4409896, name: 'Springfield', latitude: 37.21533, longitude: -93.29824, timezone: 'America/Chicago', country_code: 'US', country: 'United States', admin1: 'Missouri' },
    { id: 4250542, name: 'Springfield', latitude: 39.80172, longitude: -89.64371, timezone: 'America/Chicago', country_code: 'US', country: 'United States', admin1: 'Illinois' },
  ],
};
const hongKong = {
  results: [{ id: 1819729, name: 'Hong Kong', latitude: 22.27832, longitude: 114.17469, timezone: 'Asia/Hong_Kong', country_code: 'HK' }],
};

test('places with the same name can be told apart', async () => {
  const places = await searchPlaces('Springfield', async () => springfield);
  expect(places.map(placeLabel)).toEqual([
    'Springfield, Missouri, United States',
    'Springfield, Illinois, United States',
  ]);
  expect(places[0]).toEqual({
    name: 'Springfield',
    region: 'Missouri',
    country: 'United States',
    latitude: 37.21533,
    longitude: -93.29824,
    timeZone: 'America/Chicago',
  });
});

test('a place without a region or country still works', async () => {
  const [place] = await searchPlaces('Hong Kong', async () => hongKong);
  expect(place).toMatchObject({ region: null, country: '', timeZone: 'Asia/Hong_Kong' });
  expect(placeLabel(place)).toBe('Hong Kong');
});

test('no matches gives an empty list', async () => {
  expect(await searchPlaces('zzqqxx', async () => ({ generationtime_ms: 0.1 }))).toEqual([]);
});

test('results that could not be used for a forecast are left out', async () => {
  const noZone = { results: [{ name: 'Nowhere', latitude: 1, longitude: 1 }] };
  expect(await searchPlaces('Nowhere', async () => noZone)).toEqual([]);
});

test('typed text is sent safely, and nothing is sent for a single letter', async () => {
  const urls: string[] = [];
  const getJson = async (url: string) => (urls.push(url), {});
  await searchPlaces(' São Paulo & co ', getJson);
  await searchPlaces('R', getJson);
  expect(urls).toHaveLength(1);
  expect(new URL(urls[0]).searchParams.get('name')).toBe('São Paulo & co');
});
