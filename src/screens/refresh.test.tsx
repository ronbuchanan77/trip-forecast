import { useNetworkState } from 'expo-network';
import { act, screen } from 'expo-router/testing-library';
import { AppState } from 'react-native';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve, visualCrossingDays } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

const NOON = new Date(2027, 4, 20, 12, 0);
setUpPhone({ now: NOON });

const weather = (high: number) => () =>
  visualCrossingDays({ '2027-05-21': { high, low: 10 }, '2027-05-22': { high, low: 10 } });

const later = (hours: number, minutes = 0) =>
  jest.setSystemTime(new Date(NOON.getTime() + (hours * 60 + minutes) * 60_000));

/** Opens a saved trip to Rome on May 21 and 22, first forecast at noon on May 20. */
async function openTrip(high = 20) {
  const servers = serve({ visualCrossing: weather(high) });
  const app = await openApp();
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Friday, May 21, 2027');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');
  await screen.findAllByText('20° / 10°');
  return { app, servers };
}

/** Pulls down the list on the screen in front. */
async function pullDown() {
  await act(async () => screen.getByTestId('weather-scroll').props.refreshControl.props.onRefresh());
}

async function returnToApp() {
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(async () =>
    listeners.filter(([type]) => type === 'change').forEach(([, listener]) => listener('active')),
  );
}

beforeEach(() => {
  jest.spyOn(AppState, 'addEventListener').mockClear(); // forget earlier tests' listeners
  jest.mocked(useNetworkState).mockReturnValue({ isConnected: true });
});

test.each([
  ['2 hours 59 minutes', 2, 59, 0],
  ['3 hours 1 minute', 3, 1, 1],
])('returning to the app with a forecast %s old', async (_, hours, minutes, requests) => {
  await openTrip();
  const servers = serve({ visualCrossing: weather(30) });
  later(hours, minutes);
  await returnToApp();
  expect(servers.count('visualCrossing')).toBe(requests);
});

test('opening the app refreshes an old forecast without opening the trip', async () => {
  const { app } = await openTrip();
  await app.unmount();
  later(4);
  const servers = serve({ visualCrossing: weather(30) });
  await openApp();
  expect(servers.count('visualCrossing')).toBe(1);
  await press(/^Italy/);
  expect(screen.getAllByText('30° / 10°')).toHaveLength(2);
});

test('pulling down always fetches, however new the forecast is', async () => {
  await openTrip();
  serve({ visualCrossing: weather(30) });
  await pullDown();
  expect(screen.getAllByText('30° / 10°')).toHaveLength(2);
});

test('pulling down works in day detail and in the trip list', async () => {
  const { app } = await openTrip();
  await press(/^Friday, May 21/);
  serve({ visualCrossing: weather(30) });
  await pullDown();
  expect(screen.getByText('30° / 10°')).toBeOnTheScreen();
  await app.unmount();

  await openApp();
  const servers = serve({ visualCrossing: weather(40) });
  await pullDown();
  expect(servers.count('visualCrossing')).toBe(1);
});

test('past trips and days too far ahead are not asked about', async () => {
  const { app } = await openTrip();
  await app.unmount();
  jest.setSystemTime(new Date(2027, 5, 30, 12, 0));
  const servers = serve({ visualCrossing: weather(30) });
  await openApp();
  await pullDown();
  expect(servers.count('visualCrossing')).toBe(0);
});

test('says when the forecast was updated', async () => {
  await openTrip();
  expect(screen.getByText('Updated 12 PM')).toBeOnTheScreen();
});

test('if everything fails, the saved forecast and its time stay, with a short explanation', async () => {
  await openTrip();
  serve({});
  later(1);
  await pullDown();
  expect(screen.getAllByText('20° / 10°')).toHaveLength(2);
  expect(screen.getByText('Couldn’t update just now. Updated 12 PM')).toBeOnTheScreen();
});

test('offline, says so and how old the forecast is, and the trip can still be edited', async () => {
  const { app } = await openTrip();
  await app.unmount();
  serve({ placeSearch: undefined });
  jest.mocked(useNetworkState).mockReturnValue({ isConnected: false });
  jest.setSystemTime(new Date(2027, 4, 21, 8, 0));

  await openApp();
  await press(/^Italy/);
  expect(screen.getByText('Offline – updated yesterday 12 PM')).toBeOnTheScreen();
  expect(screen.getAllByText('20° / 10°')).toHaveLength(2);

  await press('Arrange days');
  await press('Delete Saturday, May 22, 2027');
  await press('Delete day');
  await press('Done arranging');
  expect(screen.getAllByText('20° / 10°')).toHaveLength(1);
});

test('pulling down does not wait for past averages', async () => {
  let answer = (_: unknown) => {};
  const slowReply = new Promise((resolve) => (answer = resolve));
  serve({}); // the first try fails, so pulling down tries again
  await openApp();
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Next month');
  await press('Wednesday, June 30, 2027');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');

  const servers = serve({ pastWeather: () => slowReply });
  await act(async () => {
    screen.getByTestId('weather-scroll').props.refreshControl.props.onRefresh();
  });
  expect(servers.count('pastWeather')).toBeGreaterThan(0);
  expect(screen.getByTestId('weather-scroll').props.refreshControl.props.refreshing).toBe(false);
  await act(async () => answer({}));
});
