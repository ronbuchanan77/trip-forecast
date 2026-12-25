import romeJune from './fixtures/romeJune.json';
import { fetchTypical } from './typical';

const place = { latitude: 41.89, longitude: 12.51, timeZone: 'Europe/Rome' };

/** A past-weather service whose readings depend only on the date asked about. */
function pastWeather(read: (date: string) => { high: number | null; low: number | null; rain: number | null }) {
  const asked: { from: string; to: string }[] = [];
  const getJson = async (url: string) => {
    const query = new URL(url).searchParams;
    const [from, to] = [query.get('start_date')!, query.get('end_date')!];
    asked.push({ from, to });
    const time: string[] = [];
    for (let at = Date.parse(from); at <= Date.parse(to); at += 86_400_000) {
      time.push(new Date(at).toISOString().slice(0, 10));
    }
    const readings = time.map((date) => read(date));
    return {
      daily: {
        time,
        temperature_2m_max: readings.map(({ high }) => high),
        temperature_2m_min: readings.map(({ low }) => low),
        precipitation_sum: readings.map(({ rain }) => rain),
      },
    };
  };
  return { asked, getJson };
}

test('averages the same week in the last 10 years', async () => {
  // Highs rise one degree a year from 20 in 2017 to 29 in 2026, averaging 24.5.
  const service = pastWeather((date) => ({
    high: 20 + Number(date.slice(0, 4)) - 2017,
    low: 10,
    // Two wet days in each seven. 0.9 mm does not count as a wet day.
    rain: ({ '15': 1, '16': 8, '17': 0.9 } as Record<string, number>)[date.slice(8)] ?? 0,
  }));

  const typical = await fetchTypical(place, ['2027-06-18'], '2027-05-01', service.getJson);

  expect(typical).toEqual({
    '2027-06-18': { high: 24.5, low: 10, rainShare: 2 / 7, firstYear: 2017, lastYear: 2026 },
  });
  expect(service.asked).toHaveLength(10);
  expect(service.asked[0]).toEqual({ from: '2017-06-15', to: '2017-06-21' });
});

test('the week can cross New Year', async () => {
  const service = pastWeather(() => ({ high: 5, low: 0, rain: 0 }));
  await fetchTypical(place, ['2028-01-01'], '2027-05-01', service.getJson);
  expect(service.asked[0]).toEqual({ from: '2017-12-29', to: '2018-01-04' });
  expect(service.asked[9]).toEqual({ from: '2026-12-29', to: '2027-01-04' });
});

test('February 29 uses February 28 in other years', async () => {
  const service = pastWeather(() => ({ high: 5, low: 0, rain: 0 }));
  const typical = await fetchTypical(place, ['2028-02-29'], '2027-05-01', service.getJson);
  expect(service.asked[0]).toEqual({ from: '2018-02-25', to: '2018-03-03' });
  expect(service.asked[2]).toEqual({ from: '2020-02-26', to: '2020-03-03' });
  expect(Object.keys(typical)).toEqual(['2028-02-29']);
});

test('a whole stay is fetched with one request per year, and each day gets its own average', async () => {
  const service = pastWeather((date) => ({ high: Number(date.slice(8)), low: 0, rain: 0 }));
  const typical = await fetchTypical(
    place,
    ['2027-06-10', '2027-06-11', '2027-06-12'],
    '2027-05-01',
    service.getJson,
  );
  expect(service.asked).toHaveLength(10);
  expect(Object.values(typical).map(({ high }) => high)).toEqual([10, 11, 12]);
});

test('a date with records for less than half the years has no average', async () => {
  const service = pastWeather((date) =>
    date.startsWith('2026') ? { high: 30, low: 20, rain: null } : { high: null, low: null, rain: null },
  );
  expect(await fetchTypical(place, ['2027-06-18'], '2027-05-01', service.getJson)).toEqual({});
});

test('a week too recent for the records to be complete is not used', async () => {
  const service = pastWeather(() => ({ high: 5, low: 0, rain: 0 }));
  await fetchTypical(place, ['2028-05-01'], '2027-05-08', service.getJson);
  expect(service.asked[9]).toEqual({ from: '2026-04-28', to: '2026-05-04' });
});

test('real records: Rome in mid-June', async () => {
  // The real service's readings for June 15–21, 2016–2025.
  const { daily } = romeJune;
  const readings = new Map(
    daily.time.map((date, row) => [
      date,
      {
        high: daily.temperature_2m_max[row],
        low: daily.temperature_2m_min[row],
        rain: daily.precipitation_sum[row],
      },
    ]),
  );
  const service = pastWeather((date) => readings.get(date)!);
  const typical = (await fetchTypical(place, ['2026-06-18'], '2026-05-01', service.getJson))['2026-06-18'];

  expect(typical.high).toBeCloseTo(30.25, 2);
  expect(typical.low).toBeCloseTo(18.05, 2);
  expect(typical.rainShare).toBeCloseTo(6 / 70);
});
