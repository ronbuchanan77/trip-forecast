import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { act, renderRouter, screen } from 'expo-router/testing-library';
import { userEvent } from '@testing-library/react-native';
import { Alert, AppState } from 'react-native';

import { openNodeDatabase } from '@/testing/nodeDatabase';

// The phone's SQLite is replaced by a real SQLite file, so storage runs for real.
jest.mock('expo-sqlite', () => ({ openDatabaseSync: (name: string) => mockOpenDatabase(name) }));

const connections: { closeSync(): void }[] = [];
let folder: string;

function mockOpenDatabase(name: string) {
  const db = openNodeDatabase(join(folder, name));
  connections.push(db);
  return db;
}

const user = userEvent.setup();

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'trips-'));
  jest.spyOn(Alert, 'alert').mockImplementation();
  jest.useFakeTimers({ now: new Date(2027, 4, 20, 9, 0) }); // May 20, 2027
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  connections.splice(0).forEach((connection) => connection.closeSync());
  rmSync(folder, { recursive: true });
});

const openApp = () => renderRouter('./src/app');
const press = (name: string) => user.press(screen.getByRole('button', { name }));

/** Adds a trip starting on a day of the current month, May 2027. */
async function addTrip(name: string, dayLabel: string) {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), name);
  await press(dayLabel);
  await press('Save');
}

/** Presses a button in the phone's most recent confirmation prompt. */
async function answerPrompt(button: string) {
  const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];
  await act(async () => buttons?.find(({ text }) => text === button)?.onPress?.());
}

test('a new trip appears in the list and is still there after a restart', async () => {
  const app = await openApp();
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();

  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Next month');
  await press('Tuesday, June 1, 2027');
  await press('Save');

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
