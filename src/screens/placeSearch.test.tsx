import { act, screen } from 'expo-router/testing-library';

import { openApp, press, setUpPhone, user } from '@/testing/phone';
import { serve } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

const springfield = (admin1: string, latitude: number) => ({
  name: 'Springfield', admin1, country: 'United States', latitude, longitude: -90, timezone: 'America/Chicago',
});

async function openStayForm() {
  await openApp();
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Private family visit');
  await press('Save');
  await press('Add a stay');
}

test('any place can be found by name and added to a trip', async () => {
  const servers = serve({
    placeSearch: () => ({ results: [springfield('Missouri', 37.2), springfield('Illinois', 39.8)] }),
  });
  await openStayForm();
  await user.type(screen.getByLabelText('Search for a place'), 'Springfield');

  await user.press(await screen.findByRole('button', { name: 'Springfield, Illinois, United States' }));
  await press('Add stay');

  expect(screen.getAllByText('Springfield').length).toBeGreaterThan(0);
  const forecastRequest = servers.requests.find(({ host }) => host === 'api.open-meteo.com');
  expect(forecastRequest?.searchParams.get('latitude')).toBe('39.8');
  expect(servers.requests.join()).not.toContain('Private');
});

test('a search with no matches says so', async () => {
  serve({ placeSearch: () => ({}) });
  await openStayForm();
  await user.type(screen.getByLabelText('Search for a place'), 'zzqqxx');
  expect(await screen.findByText('No places found for “zzqqxx”.')).toBeOnTheScreen();
});

test('a search that cannot reach the service explains why and can be retried', async () => {
  serve({ placeSearch: undefined });
  await openStayForm();
  await user.type(screen.getByLabelText('Search for a place'), 'Springfield');
  expect(
    await screen.findByText('Place search needs an internet connection. Check it and try again.'),
  ).toBeOnTheScreen();

  serve({ placeSearch: () => ({ results: [springfield('Missouri', 37.2)] }) });
  await press('Try again');
  expect(await screen.findByRole('button', { name: /^Springfield, Missouri/ })).toBeOnTheScreen();
});

test('a slow reply to an earlier search never replaces newer results', async () => {
  const replies: Record<string, (reply: unknown) => void> = {};
  serve({ placeSearch: (url) => new Promise((resolve) => (replies[url.searchParams.get('name')!] = resolve)) });
  await openStayForm();
  const box = screen.getByLabelText('Search for a place');
  await user.type(box, 'Rome');
  await act(async () => jest.advanceTimersByTime(1000));
  await user.clear(box);
  await user.type(box, 'Oslo');
  await act(async () => jest.advanceTimersByTime(1000));

  const city = (name: string) => ({ results: [{ name, latitude: 1, longitude: 1, timezone: 'Europe/Rome' }] });
  await act(async () => replies.Oslo(city('Oslo')));
  await act(async () => replies.Rome(city('Rome')));

  expect(screen.getByRole('button', { name: 'Oslo' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Rome' })).toBeNull();
});
