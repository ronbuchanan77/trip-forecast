import { act, fireEvent, screen, testRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date(2027, 4, 20, 12, 0) });

const forecast = () => ({
  days: [
    { datetime: '2027-05-20', tempmax: 25, tempmin: 15, precip: 5.08, windspeed: 16.09 },
    { datetime: '2027-05-21', tempmax: 25, tempmin: 15 },
  ],
});

async function createTrip() {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');
}

test('one switch changes every screen to imperial, without fetching again, and is remembered', async () => {
  const servers = serve({ visualCrossing: forecast });
  const app = await openApp();
  await createTrip();
  expect(await screen.findAllByText('25° / 15°')).toHaveLength(2);
  const requests = servers.requests.length;

  await testRouter.navigate('/settings');
  await act(async () =>
    fireEvent(screen.getByRole('switch', { name: 'Use metric units (°C, km/h, mm)' }), 'valueChange', false),
  );
  await app.unmount();

  await openApp();
  await press(/^Italy/);
  expect(screen.getAllByText('77° / 59°')).toHaveLength(2);
  await press(/^Thursday, May 20/);
  expect(screen.getByLabelText('Wind, 10 mph')).toBeOnTheScreen();
  expect(screen.getByLabelText('Rain amount, 0.2 in')).toBeOnTheScreen();
  expect(servers.requests).toHaveLength(requests);
});

test('credits every provider, links to them, and says the data was blended', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  await openApp();
  await press('Settings');

  await user.press(screen.getByRole('link', { name: 'Weather data by Open-Meteo.com' }));
  await user.press(screen.getByRole('link', { name: 'Open-Meteo’s licence, CC BY 4.0' }));
  await user.press(screen.getByRole('link', { name: 'Visual Crossing Weather' }));
  expect(open.mock.calls.flat()).toEqual([
    'https://open-meteo.com/',
    'https://creativecommons.org/licenses/by/4.0/',
    'https://www.visualcrossing.com/',
  ]);
  expect(screen.getByText(/combines several forecasts into one/)).toBeOnTheScreen();
});

test('shows whether each provider answered last time', async () => {
  serve({ visualCrossing: forecast });
  await openApp();
  await press('Settings');
  expect(screen.getByText('Open-Meteo: not asked since the app was opened')).toBeOnTheScreen();
  await testRouter.back('/');

  await createTrip();
  await screen.findAllByText('25° / 15°');
  await testRouter.navigate('/settings');
  expect(screen.getByText('Open-Meteo: did not answer, 12 PM')).toBeOnTheScreen();
  expect(screen.getByText('Visual Crossing: working, 12 PM')).toBeOnTheScreen();
});
