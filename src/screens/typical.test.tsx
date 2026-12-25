import { screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve, visualCrossingDays } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

/** Every past day had a high of 25 °C and a low of 15 °C, with rain on two days in seven. */
function pastWeather(url: URL) {
  const from = Date.parse(url.searchParams.get('start_date')!);
  const to = Date.parse(url.searchParams.get('end_date')!);
  const time = Array.from({ length: (to - from) / 86_400_000 + 1 }, (_, index) =>
    new Date(from + index * 86_400_000).toISOString().slice(0, 10),
  );
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => 25),
      temperature_2m_min: time.map(() => 15),
      precipitation_sum: time.map((_, index) => (index % 7 < 2 ? 5 : 0)),
    },
  };
}

/** A trip of two days in Rome starting June 18, 2027, too far ahead to forecast. */
async function createFarTrip() {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Next month');
  await press('Friday, June 18, 2027');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');
}

test('a day too far ahead shows typical weather that cannot be mistaken for a forecast', async () => {
  serve({ pastWeather });
  await openApp();
  await createFarTrip();

  const [typical] = await screen.findAllByText('Typical: 25° / 15°');
  expect(screen.getAllByText('Rain on about 3 in 10 days')).toHaveLength(2);
  expect(screen.getByText('No forecast yet – expected around June 4')).toBeOnTheScreen();
  expect(StyleSheet.flatten(typical.parent!.props.style)).toMatchObject({ borderStyle: 'dashed' });
  expect(screen.queryByTestId('weather-art', { includeHiddenElements: true })).toBeNull();
  expect(
    screen.getByRole('button', { name: /^Friday, June 18/ }).props.accessibilityValue.text,
  ).toBe(
    'No forecast yet – expected around June 4. Typical weather, not a forecast: high 25°, low 15°, rain on about 3 in 10 days',
  );
});

test('day detail says which years the averages come from, and shows no hours', async () => {
  serve({ pastWeather });
  await openApp();
  await createFarTrip();
  await press(/^Friday, June 18/);

  expect(
    screen.getByText('Not a forecast. Average for this time of year, based on 2017–2026.'),
  ).toBeOnTheScreen();
  expect(screen.queryByText('Hour by hour')).toBeNull();
});

test('typical weather is fetched once, then kept', async () => {
  const servers = serve({ pastWeather });
  const app = await openApp();
  await createFarTrip();
  await screen.findAllByText('Typical: 25° / 15°');
  expect(servers.count('pastWeather')).toBe(10);
  await app.unmount();

  await openApp();
  await press(/^Italy/);
  expect(screen.getAllByText('Typical: 25° / 15°')).toHaveLength(2);
  expect(servers.count('pastWeather')).toBe(10);
});

test('if typical weather cannot be loaded, the day still says there is no forecast yet', async () => {
  serve({});
  await openApp();
  await createFarTrip();
  expect(await screen.findByText('No forecast yet – expected around June 4')).toBeOnTheScreen();
  expect(screen.queryByText(/Typical/)).toBeNull();
});

test('a real forecast replaces typical weather, and a failed one does not bring it back', async () => {
  serve({ pastWeather });
  let app = await openApp();
  await createFarTrip();
  await screen.findAllByText('Typical: 25° / 15°');
  await app.unmount();

  jest.setSystemTime(new Date('2027-06-12T10:00:00Z'));
  serve({ pastWeather });
  app = await openApp();
  await press(/^Italy/);
  expect(await screen.findAllByText('Forecast unavailable')).toHaveLength(2);
  expect(screen.queryByText(/Typical/)).toBeNull();
  await app.unmount();

  serve({
    pastWeather,
    visualCrossing: () =>
      visualCrossingDays({ '2027-06-18': { high: 30, low: 20 }, '2027-06-19': { high: 30, low: 20 } }),
  });
  await openApp();
  await press(/^Italy/);
  expect(await screen.findAllByText('30° / 20°')).toHaveLength(2);
  expect(screen.queryByText(/Typical/)).toBeNull();
});
