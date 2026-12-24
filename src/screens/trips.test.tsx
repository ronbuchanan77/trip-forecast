import { act, screen, testRouter } from 'expo-router/testing-library';
import { Alert, AppState } from 'react-native';

import { answerPrompt, openApp, press, setUpPhone, user } from '@/testing/phone';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date(2027, 4, 20, 9, 0) }); // May 20, 2027

/** Adds a trip starting on a day of the current month, May 2027, and returns to the list. */
async function addTrip(name: string, dayLabel: string) {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), name);
  await press(dayLabel);
  await press('Save');
  await testRouter.back('/');
}

test('a new trip appears in the list and is still there after a restart', async () => {
  const app = await openApp();
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();

  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Next month');
  await press('Tuesday, June 1, 2027');
  await press('Save');
  await testRouter.back('/');

  expect(await screen.findByText('Italy')).toBeOnTheScreen();
  expect(screen.getByText('Tue, Jun 1, 2027')).toBeOnTheScreen();
  expect(screen.getByText('In 12 days')).toBeOnTheScreen();

  await app.unmount();
  await openApp();
  expect(screen.getByText('Italy')).toBeOnTheScreen();
});

test('a trip cannot be saved without a name', async () => {
  await openApp();
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), '   ');
  await press('Save');

  expect(screen.getByText('Enter a trip name')).toBeOnTheScreen();

  await user.type(screen.getByLabelText('Trip name'), 'Italy ');
  expect(screen.queryByText('Enter a trip name')).toBeNull();
  await press('Save');
  expect(screen.getByText('Italy')).toBeOnTheScreen();
});

test('a trip can be renamed', async () => {
  await openApp();
  await addTrip('Itly', 'Monday, May 31, 2027');

  await user.press(screen.getByRole('button', { name: /^Itly/ }));
  await press('Edit');
  await user.clear(screen.getByLabelText('Trip name'));
  await press('Save');
  expect(screen.getByText('Enter a trip name')).toBeOnTheScreen();

  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Save');

  expect(screen.getByText('Italy')).toBeOnTheScreen();
  expect(screen.queryByText('Itly')).toBeNull();
});

test('a trip is deleted only after confirming', async () => {
  await openApp();
  await addTrip('Italy', 'Monday, May 31, 2027');
  await user.press(screen.getByRole('button', { name: /^Italy/ }));
  await press('Edit');

  await press('Delete trip');
  expect(Alert.alert).toHaveBeenCalledWith('Delete “Italy”?', expect.any(String), expect.any(Array));
  await answerPrompt('Cancel');
  expect(screen.getByLabelText('Trip name')).toHaveDisplayValue('Italy');

  await press('Delete trip');
  await answerPrompt('Delete');
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();
  expect(screen.queryByText('Italy')).toBeNull();
});

test('finished trips are listed under Past, without a countdown', async () => {
  await openApp();
  await addTrip('Italy', 'Monday, May 31, 2027');
  expect(screen.queryByText('Past')).toBeNull();

  await addTrip('Spain', 'Saturday, May 1, 2027');

  expect(screen.getByRole('header', { name: 'Past' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Spain, Saturday, May 1, 2027' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Italy, Monday, May 31, 2027, In 11 days' }),
  ).toBeOnTheScreen();
});

test('countdowns are right after leaving the app open overnight', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  await openApp();
  await addTrip('Italy', 'Friday, May 21, 2027');
  expect(screen.getByText('Tomorrow')).toBeOnTheScreen();

  jest.setSystemTime(new Date(2027, 4, 21, 8, 0));
  await act(async () => {
    listen.mock.calls.filter(([type]) => type === 'change').forEach(([, handler]) => handler('active'));
  });

  expect(screen.getByText('Starts today')).toBeOnTheScreen();
});
