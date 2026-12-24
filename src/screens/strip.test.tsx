import { screen, testRouter } from 'expo-router/testing-library';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve, visualCrossingDays } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

const pastWeather = (url: URL) => {
  const from = Date.parse(url.searchParams.get('start_date')!);
  const time = Array.from({ length: 40 }, (_, day) =>
    new Date(from + day * 86_400_000).toISOString().slice(0, 10),
  );
  return {
    daily: { time, temperature_2m_max: time.map(() => 25), temperature_2m_min: time.map(() => 15) },
  };
};

/** Adds a trip to Rome starting on a day of May 2027, then returns to the list. */
async function addTrip(name: string, startDay: string, nights: number) {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), name);
  await press(startDay);
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await user.clear(screen.getByLabelText('Nights'));
  await user.type(screen.getByLabelText('Nights'), String(nights));
  await press('Add stay');
  await testRouter.back('/');
}

const stripOf = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}`) }).props.accessibilityValue?.text;

test('previews each day: forecast, nothing yet, and typical weather marked as such', async () => {
  serve({
    pastWeather,
    visualCrossing: () => visualCrossingDays({ '2027-06-02': { high: 30, low: 20, conditions: 'Rain' } }),
  });
  await openApp();
  await addTrip('Italy', 'Monday, May 31, 2027', 4);

  expect(stripOf('Italy')).toBe(
    'Mon, no forecast; Tue, no forecast; Wed, Rain, 86°; Thu, no forecast; Fri, typical 77°',
  );
  expect(screen.getAllByText('Typical')).toHaveLength(1);
});

test('a long trip previews its next five days and counts the rest', async () => {
  serve({
    visualCrossing: () => visualCrossingDays({ '2027-05-20': { high: 30, low: 20 }, '2027-05-21': { high: 30, low: 20 } }),
  });
  await openApp();
  await addTrip('Italy', 'Tuesday, May 18, 2027', 9);

  // Two days have passed, five are shown, three are left.
  expect(stripOf('Italy')).toMatch(/^Thu, Clear, 86°; Fri, Clear, 86°; Sat, /);
  expect(screen.getByText('+3')).toBeOnTheScreen();
});

test('past trips show no weather', async () => {
  serve({});
  await openApp();
  await addTrip('Spain', 'Saturday, May 1, 2027', 1);
  expect(stripOf('Spain')).toBeUndefined();
});
