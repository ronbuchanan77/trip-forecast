import rome from './fixtures/openMeteoRome.json';
import { fetchOpenMeteo } from './openMeteo';

const place = { latitude: 41.89, longitude: 12.51, timeZone: 'Europe/Rome' };

const hoursOf = (date: string) =>
  Array.from({ length: 24 }, (_, hour) => `${date}T${String(hour).padStart(2, '0')}:00`);

/** A documented-shape reply for two days, with values named per model. */
const reply = {
  daily: {
    time: ['2027-06-01', '2027-06-02'],
    temperature_2m_max_ecmwf_ifs025: [28, 29],
    temperature_2m_min_ecmwf_ifs025: [17, 18],
    precipitation_probability_max_ecmwf_ifs025: [10, null],
    weather_code_ecmwf_ifs025: [2, 95],
    sunrise_ecmwf_ifs025: ['2027-06-01T05:36', '2027-06-02T05:35'],
    temperature_2m_max_icon_seamless: [27, 25],
    temperature_2m_min_icon_seamless: [16, 20],
  },
  hourly: {
    time: [...hoursOf('2027-06-01'), ...hoursOf('2027-06-02')],
    temperature_2m_ecmwf_ifs025: Array(48).fill(20),
    weather_code_ecmwf_ifs025: Array(48).fill(61),
    // This model's forecast runs out at noon on the second day.
    temperature_2m_icon_seamless: [...Array(36).fill(21), ...Array(12).fill(null)],
  },
};

test('each weather model becomes its own source', async () => {
  const sources = await fetchOpenMeteo(place, async () => reply);

  expect(sources).toHaveLength(2);
  expect(sources[0].days['2027-06-01']).toMatchObject({
    high: 28,
    low: 17,
    rainChance: 10,
    condition: 'partlyCloudy',
    sunrise: '2027-06-01T05:36',
  });
  expect(sources[0].days['2027-06-02']).toMatchObject({ rainChance: null, condition: 'thunderstorm' });
  expect(sources[0].hours['2027-06-01T09:00']).toMatchObject({ temperature: 20, condition: 'rain' });
  expect(sources[1].days['2027-06-01']).toMatchObject({ high: 27, low: 16, condition: null });
});

test('a day a model only partly covers is left out, but its hours are kept', async () => {
  const [, icon] = await fetchOpenMeteo(place, async () => reply);
  expect(Object.keys(icon.days)).toEqual(['2027-06-01']);
  expect(icon.hours['2027-06-02T11:00'].temperature).toBe(21);
  expect(icon.hours['2027-06-02T12:00']).toBeUndefined();
});

test('days are the destination’s days, for the whole forecast range', async () => {
  let asked = new URLSearchParams();
  await fetchOpenMeteo(place, async (url) => {
    asked = new URL(url).searchParams;
    return reply;
  });
  expect(asked.get('timezone')).toBe('Europe/Rome');
  expect(asked.get('forecast_days')).toBe('15');
});

test('a reply that is not a forecast is an error', async () => {
  await expect(fetchOpenMeteo(place, async () => ({ error: true }))).rejects.toThrow();
});

test('a real reply: each model covers only its own full days', async () => {
  const sources = await fetchOpenMeteo(place, async () => rome);

  // ECMWF, GFS, ICON and GEM. GFS and GEM also send rain chances for later days,
  // which must not turn into days of their own.
  expect(sources.map(({ days }) => Object.keys(days).at(-1))).toEqual([
    '2027-01-07',
    '2027-01-08',
    '2026-12-31',
    '2027-01-02',
  ]);
  for (const { days, hours } of sources) {
    expect(Object.keys(days)[0]).toBe('2026-12-25');
    expect(Object.values(days).every(({ high, low, rainChance }) => ![high, low, rainChance].includes(null))).toBe(true);
    expect(Object.keys(hours)[0]).toBe('2026-12-25T00:00');
  }
});
