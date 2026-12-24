import { fireEvent, screen, testRouter } from 'expo-router/testing-library';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date(2027, 4, 20, 9, 0) }); // May 20, 2027

/** Creates a trip starting June 1, 2027, which opens its summary. */
async function createTrip(name = 'Italy') {
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), name);
  await press('Next month');
  await press('Tuesday, June 1, 2027');
  await press('Save');
}

async function addStay(place: string, nights: number) {
  await press('Add a stay');
  await pickPlace(place);
  await user.clear(screen.getByLabelText('Nights'));
  await user.type(screen.getByLabelText('Nights'), String(nights));
  await press('Add stay');
}

/** What each day row says, in order. */
const dayRows = () =>
  screen.queryAllByRole('button', { name: /^\w+day, / }).map((row) => row.props.accessibilityLabel);

test('stays fill a trip with dated days', async () => {
  const app = await openApp();
  await createTrip();
  expect(screen.getByText('No days yet. Add your first stay.')).toBeOnTheScreen();

  await addStay('Rome', 2);
  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Rome',
    'Thursday, June 3, 2027, Rome',
  ]);

  await addStay('Florence', 1);
  const filled = [
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Rome',
    'Thursday, June 3, 2027, Florence',
    'Friday, June 4, 2027, Florence',
  ];
  expect(dayRows()).toEqual(filled);

  await testRouter.back('/');
  expect(screen.getByText('Tue, Jun 1 – Fri, Jun 4, 2027')).toBeOnTheScreen();

  await app.unmount();
  await openApp();
  await press(/^Italy/);
  expect(dayRows()).toEqual(filled);
});

test('the departure day can be left out', async () => {
  await openApp();
  await createTrip();
  await press('Add a stay');
  await pickPlace('Rome');
  await fireEvent(screen.getByRole('switch', { name: 'Add departure day' }), 'valueChange', false);
  await press('Add stay');

  expect(dayRows()).toEqual(['Tuesday, June 1, 2027, Rome']);
});

test.each(['', '0', '-2', '1.5', '366'])('"%s" is not accepted as a number of nights', async (nights) => {
  await openApp();
  await createTrip();
  await press('Add a stay');
  await pickPlace('Rome');
  await user.clear(screen.getByLabelText('Nights'));
  if (nights) await user.type(screen.getByLabelText('Nights'), nights);
  await press('Add stay');

  expect(screen.getByText('Enter a whole number of nights, from 1 to 365')).toBeOnTheScreen();
});

test('one day can be edited without changing the others', async () => {
  await openApp();
  await createTrip();
  await addStay('Rome', 2);

  await press('Wednesday, June 2, 2027, Rome');
  await press('Change place');
  await pickPlace('Florence');
  await user.type(screen.getByLabelText('Title (optional)'), 'Day trip');
  await user.type(screen.getByLabelText('Notes (optional)'), 'Train at 9:15');
  await press('Save');

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence, Day trip',
    'Thursday, June 3, 2027, Rome',
  ]);

  await press(/^Wednesday, June 2/);
  expect(screen.getByLabelText('Notes (optional)')).toHaveDisplayValue('Train at 9:15');
});

test('a stay added after moving the departure day home leaves that day alone', async () => {
  await openApp();
  await createTrip();
  await addStay('Rome', 1);
  await press('Wednesday, June 2, 2027, Rome');
  await press('Change place');
  await pickPlace('London');
  await press('Save');

  await addStay('Paris', 1);

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, London',
    'Thursday, June 3, 2027, Paris',
    'Friday, June 4, 2027, Paris',
  ]);
});
