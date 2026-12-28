import { act, screen, testRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve, visualCrossingDays } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date(2027, 4, 20, 12, 0) }); // May 20, 2027, at noon

/** Six days from May 21, each 20 °C high and 10 °C low. */
const WEEK = ['2027-05-21', '2027-05-22', '2027-05-23', '2027-05-24', '2027-05-25', '2027-05-26'];
const week = () =>
  visualCrossingDays(Object.fromEntries(WEEK.map((date) => [date, { high: 20, low: 10 }])));

/** Creates a trip, then adds each stay as [place, nights]. Ends on the trip's summary. */
async function createTrip(name: string, startDay: string, stays: [string, number][] = []) {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), name);
  await press(startDay);
  await press('Save');
  for (const [place, nights] of stays) {
    await press('Add a stay');
    await pickPlace(place);
    await user.clear(screen.getByLabelText('Nights'));
    await user.type(screen.getByLabelText('Nights'), String(nights));
    await press('Add stay');
  }
}

/** Pulls down the list or summary on the screen in front. */
async function pullDown() {
  await act(async () => screen.getByTestId('weather-scroll').props.refreshControl.props.onRefresh());
}

// Issue #5: reorder and move the whole trip.
test('trips may overlap in dates', async () => {
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027');
  await testRouter.back('/');
  await createTrip('Spain', 'Friday, May 21, 2027');
  await testRouter.back('/');

  expect(await screen.findByText('Italy')).toBeOnTheScreen();
  expect(screen.getByText('Spain')).toBeOnTheScreen();
  expect(jest.mocked(Alert.alert)).not.toHaveBeenCalled();
});

// Issue #6: search for any place.
test('a day’s place can be changed by searching for any place', async () => {
  serve({ visualCrossing: week });
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Rome', 1]]);
  await press(/^Friday, May 21/);
  await press('Edit day');
  await press('Change place');
  await pickPlace('Florence');
  await press('Save');

  expect(await screen.findByText('Florence, Tuscany, Italy')).toBeOnTheScreen();
});

test('a chosen place keeps its coordinates and time zone for its forecast', async () => {
  const servers = serve({ visualCrossing: week });
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Florence', 1]]);
  await screen.findAllByText('20° / 10°');

  const request = servers.requests.find(({ host }) => host === 'api.open-meteo.com');
  expect(request?.searchParams.get('latitude')).toBe('43.77925');
  expect(request?.searchParams.get('longitude')).toBe('11.24626');
  expect(request?.searchParams.get('timezone')).toBe('Europe/Rome');
});

// Issue #7: blended forecast in the trip summary.
test('a whole trip is forecast with one request per source', async () => {
  const servers = serve({ visualCrossing: week });
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Rome', 6]]);
  await screen.findAllByText('20° / 10°');

  expect(servers.count('visualCrossing')).toBe(1);
  expect(servers.count('openMeteo')).toBe(1);
});

test('a trip opened with no saved forecast fetches one', async () => {
  serve({});
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Rome', 1]]);
  await screen.findAllByText('Forecast unavailable');
  await testRouter.back('/');

  serve({ visualCrossing: week });
  await press(/^Italy/);
  expect(await screen.findAllByText('20° / 10°')).not.toHaveLength(0);
});

// Issue #8: day detail view.
test('hours on a daylight-saving change day are listed in the local time', async () => {
  jest.setSystemTime(new Date(2027, 2, 20, 12, 0)); // March 20, 2027, before the change
  serve({
    visualCrossing: () => ({
      days: [
        {
          datetime: '2027-03-28', tempmax: 12, tempmin: 4, conditions: 'Clear',
          hours: [
            { datetime: '01:00:00', temp: 5, conditions: 'Clear' },
            { datetime: '03:00:00', temp: 7, conditions: 'Clear' },
          ],
        },
      ],
    }),
  });
  await openApp();
  await createTrip('Italy', 'Sunday, March 28, 2027', [['Rome', 1]]);
  await press(/^Sunday, March 28/);

  const hours = screen.getAllByLabelText(/^\d+ [AP]M, /).map((row) => row.props.accessibilityLabel);
  expect(hours).toHaveLength(2);
  expect(hours[0]).toMatch(/^1 AM, Clear, 5°/);
  expect(hours[1]).toMatch(/^3 AM, Clear, 7°/);
});

// Issue #10: refresh and offline.
test('the updated time is the oldest when the trip’s places were fetched at different times', async () => {
  serve({ visualCrossing: week });
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Rome', 1]]); // fetched at 12:00

  jest.setSystemTime(new Date(2027, 4, 20, 13, 0));
  await press('Add a stay');
  await pickPlace('Florence'); // fetched at 13:00
  await press('Add stay');

  expect(await screen.findByText('Updated 12 PM')).toBeOnTheScreen();
});

test('pulling down the list fetches every current and upcoming trip', async () => {
  serve({ visualCrossing: week });
  const app = await openApp();
  await createTrip('Rome trip', 'Friday, May 21, 2027', [['Rome', 1]]);
  await testRouter.back('/');
  await createTrip('Florence trip', 'Friday, May 21, 2027', [['Florence', 1]]);
  await testRouter.back('/');
  await app.unmount();

  const servers = serve({ visualCrossing: week });
  await openApp();
  await pullDown();
  expect(servers.count('visualCrossing')).toBe(2);
});

test('day detail shows the day’s high and low, and its sunrise', async () => {
  serve({
    openMeteo: () => ({
      daily: {
        time: ['2027-05-21'],
        temperature_2m_max_ecmwf_ifs025: [25],
        temperature_2m_min_ecmwf_ifs025: [15],
        sunrise_ecmwf_ifs025: ['2027-05-21T05:42'],
      },
      hourly: { time: [] },
    }),
  });
  await openApp();
  await createTrip('Italy', 'Friday, May 21, 2027', [['Rome', 1]]);
  await press(/^Friday, May 21/);

  expect(screen.getByText('25° / 15°')).toBeOnTheScreen();
  expect(screen.getByLabelText('Sunrise, 5:42 AM')).toBeOnTheScreen();
});
