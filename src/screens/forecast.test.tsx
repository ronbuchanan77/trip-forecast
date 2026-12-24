import { screen } from 'expo-router/testing-library';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve, visualCrossingDays } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

/** Creates a trip with one stay in Rome, starting on a day of May 2027. */
async function createRomeTrip(startDay: string, nights: number) {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press(startDay);
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await user.clear(screen.getByLabelText('Nights'));
  await user.type(screen.getByLabelText('Nights'), String(nights));
  await press('Add stay');
}

/** The weather a screen reader hears for a day. */
const weatherOn = (date: string) =>
  screen.getByRole('button', { name: new RegExp(`^${date}`) }).props.accessibilityValue?.text;

test('each day shows its forecast, in Fahrenheit', async () => {
  serve({
    visualCrossing: () =>
      visualCrossingDays({
        '2027-05-21': { high: 25, low: 15, rainChance: 40, conditions: 'Rain, Overcast' },
        '2027-05-22': { high: 30, low: 20 },
      }),
  });
  await openApp();
  await createRomeTrip('Friday, May 21, 2027', 1);

  expect(await screen.findByText('77° / 59°')).toBeOnTheScreen();
  expect(weatherOn('Friday, May 21')).toBe('Rain, high 77°, low 59°, 40% chance of rain');
  expect(weatherOn('Saturday, May 22')).toBe('Clear, high 86°, low 68°, 0% chance of rain');
});

test('days 11 and later are an early outlook, and later days have no forecast yet', async () => {
  const weather = { high: 25, low: 15 };
  serve({
    visualCrossing: () =>
      visualCrossingDays({
        '2027-05-29': weather,
        '2027-05-30': weather,
        '2027-06-03': weather,
        // Averages sent past the end of the forecast must never be shown as one.
        '2027-06-04': weather,
      }),
  });
  await openApp();
  await createRomeTrip('Saturday, May 29, 2027', 6);
  await screen.findAllByText('77° / 59°');

  expect(weatherOn('Saturday, May 29')).not.toContain('Early outlook');
  expect(weatherOn('Sunday, May 30')).toContain('Early outlook – likely to change');
  expect(weatherOn('Thursday, June 3')).toContain('Early outlook – likely to change');
  expect(weatherOn('Friday, June 4')).toBe('No forecast yet – expected around May 21');
});

test('a failed request is never described as too early', async () => {
  serve({});
  await openApp();
  await createRomeTrip('Friday, May 21, 2027', 1);

  expect(await screen.findAllByText('Forecast unavailable')).toHaveLength(2);
  expect(screen.queryByText(/No forecast yet/)).toBeNull();
});

test('a saved forecast shows after a restart without asking again', async () => {
  const servers = serve({
    visualCrossing: () =>
      visualCrossingDays({ '2027-05-21': { high: 25, low: 15 }, '2027-05-22': { high: 30, low: 20 } }),
  });
  const app = await openApp();
  await createRomeTrip('Friday, May 21, 2027', 1);
  await screen.findByText('77° / 59°');
  await app.unmount();

  await openApp();
  await press(/^Italy/);
  expect(screen.getByText('77° / 59°')).toBeOnTheScreen();
  expect(servers.count('visualCrossing')).toBe(1);
});

test('a day that has passed shows the last forecast saved for it', async () => {
  serve({
    visualCrossing: () =>
      visualCrossingDays({ '2027-05-21': { high: 25, low: 15 }, '2027-05-22': { high: 30, low: 20 } }),
  });
  const app = await openApp();
  await createRomeTrip('Friday, May 21, 2027', 1);
  await screen.findByText('77° / 59°');
  await app.unmount();

  jest.setSystemTime(new Date('2027-05-22T10:00:00Z'));
  await openApp();
  await press(/^Italy/);
  expect(weatherOn('Friday, May 21')).toBe('Last forecast: Clear, high 77°, low 59°, 0% chance of rain');
});

test('after a day is inserted, each day shows the forecast for its new date', async () => {
  serve({
    visualCrossing: () =>
      visualCrossingDays({
        '2027-05-21': { high: 10, low: 0 },
        '2027-05-22': { high: 20, low: 0 },
        '2027-05-23': { high: 30, low: 0 },
      }),
  });
  await openApp();
  await createRomeTrip('Friday, May 21, 2027', 1);
  await press('Arrange days');
  await press('Add a day before Friday, May 21, 2027');
  await press('Add day');
  await press('Done arranging');

  expect(weatherOn('Friday, May 21')).toContain('high 50°');
  expect(weatherOn('Saturday, May 22')).toContain('high 68°');
  expect(weatherOn('Sunday, May 23')).toContain('high 86°');
});
