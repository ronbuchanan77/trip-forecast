import { screen } from 'expo-router/testing-library';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { lastShared, sharing, willPick } from '@/testing/phoneFiles';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));
jest.mock('expo-file-system', () => jest.requireActual('@/testing/phoneFiles').fileSystem);
jest.mock('expo-sharing', () => jest.requireActual('@/testing/phoneFiles').sharing);
jest.mock('expo-document-picker', () => jest.requireActual('@/testing/phoneFiles').picker);

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

async function createItaly() {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Friday, May 21, 2027');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');
}

test('exported trips can be imported on a new phone', async () => {
  const oldPhone = await openApp();
  await createItaly();
  await oldPhone.unmount();
  await openApp();
  await press('Settings');
  await press('Export trips');
  expect(lastShared()?.name).toBe('trip-forecast-2027-05-20.json');

  willPick(lastShared()!.text);
  await press('Import trips');
  expect(await screen.findByText('1 trip added.')).toBeOnTheScreen();

  // The original is untouched and the import is a copy beside it.
  await openApp();
  expect(screen.getAllByRole('button', { name: /^Italy/ })).toHaveLength(2);
  await user.press(screen.getAllByRole('button', { name: /^Italy/ })[1]);
  expect(screen.getByRole('button', { name: 'Friday, May 21, 2027, Rome' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Saturday, May 22, 2027, Rome' })).toBeOnTheScreen();
});

test('a file that cannot be used explains why and changes nothing', async () => {
  await openApp();
  await press('Settings');
  willPick('{"app":"trip-forecast","version":99}');
  await press('Import trips');
  expect(
    await screen.findByText(
      'This file was made by a newer version of the app. Update the app, then try again.',
    ),
  ).toBeOnTheScreen();

  await openApp();
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();
});

test('closing the file picker does nothing', async () => {
  await openApp();
  await press('Settings');
  willPick(null);
  await press('Import trips');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('with no trips there is nothing to export', async () => {
  await openApp();
  await press('Settings');
  expect(screen.getByRole('button', { name: 'Export trips' })).toBeDisabled();
  expect(screen.getByText('You have no trips to export yet.')).toBeOnTheScreen();
});

test('an export the phone cannot complete says so', async () => {
  const app = await openApp();
  await createItaly();
  await app.unmount();
  await openApp();
  jest.spyOn(sharing, 'shareAsync').mockRejectedValue(new Error('no space'));
  await press('Settings');
  await press('Export trips');
  expect(await screen.findByText('Your trips could not be exported. Try again.')).toBeOnTheScreen();
});
