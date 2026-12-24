import { fireEvent, screen, testRouter } from 'expo-router/testing-library';

import { answerPrompt, openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';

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
  await press('Edit day');
  await press('Change place');
  await pickPlace('Florence');
  await user.type(screen.getByLabelText('Title (optional)'), 'Day trip');
  await user.type(screen.getByLabelText('Notes (optional)'), 'Train at 9:15');
  await press('Save');
  await testRouter.back('/trip/1');

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence, Day trip',
    'Thursday, June 3, 2027, Rome',
  ]);

  await press(/^Wednesday, June 2/);
  await press('Edit day');
  expect(screen.getByLabelText('Notes (optional)')).toHaveDisplayValue('Train at 9:15');
});

test('a stay added after moving the departure day home leaves that day alone', async () => {
  await openApp();
  await createTrip();
  await addStay('Rome', 1);
  await press('Wednesday, June 2, 2027, Rome');
  await press('Edit day');
  await press('Change place');
  await pickPlace('London');
  await press('Save');
  await testRouter.back('/trip/1');

  await addStay('Paris', 1);

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, London',
    'Thursday, June 3, 2027, Paris',
    'Friday, June 4, 2027, Paris',
  ]);
});

const romeAndFlorence = [
  'Tuesday, June 1, 2027, Rome',
  'Wednesday, June 2, 2027, Rome',
  'Thursday, June 3, 2027, Florence',
  'Friday, June 4, 2027, Florence',
];

/** June 1–4: Rome for 2 nights, then Florence for 1. */
async function openTripToArrange() {
  await openApp();
  await createTrip();
  await addStay('Rome', 2);
  await addStay('Florence', 1);
  await press('Arrange days');
}

test('inserting a day shows a preview, shifts later days, and can be undone', async () => {
  await openTripToArrange();

  await press('Add a day after Wednesday, June 2, 2027');
  expect(screen.getByText('Trip ends Sat, Jun 5 instead of Fri, Jun 4')).toBeOnTheScreen();
  expect(screen.getByText('Florence: Thu, Jun 3 → Fri, Jun 4')).toBeOnTheScreen();
  expect(screen.getByText('Florence: Fri, Jun 4 → Sat, Jun 5')).toBeOnTheScreen();
  await press('Add day');
  await press('Done arranging');

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Rome',
    'Thursday, June 3, 2027, Rome',
    'Friday, June 4, 2027, Florence',
    'Saturday, June 5, 2027, Florence',
  ]);

  await press('Undo');
  expect(dayRows()).toEqual(romeAndFlorence);
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('cancelling the preview changes nothing', async () => {
  await openTripToArrange();
  await press('Delete Tuesday, June 1, 2027');
  await press('Cancel');
  await press('Done arranging');
  expect(dayRows()).toEqual(romeAndFlorence);
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('a day can be added before day 1 without changing the start date', async () => {
  await openTripToArrange();
  await press('Add a day before Tuesday, June 1, 2027');
  await press('Add day');
  await press('Done arranging');
  expect(dayRows()).toHaveLength(5);
  expect(dayRows()[0]).toBe('Tuesday, June 1, 2027, Rome');
});

test('deleting day 1 moves the other days earlier', async () => {
  await openTripToArrange();
  await press('Delete Tuesday, June 1, 2027');
  expect(screen.getByText('Trip ends Thu, Jun 3 instead of Fri, Jun 4')).toBeOnTheScreen();
  await press('Delete day');
  await press('Done arranging');
  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence',
    'Thursday, June 3, 2027, Florence',
  ]);
});

test('undo is gone after another edit', async () => {
  await openTripToArrange();
  await press('Delete Tuesday, June 1, 2027');
  await press('Delete day');
  await press('Done arranging');
  expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();

  await press('Tuesday, June 1, 2027, Rome');
  await press('Edit day');
  await user.type(screen.getByLabelText('Title (optional)'), 'Arrive');
  await press('Save');
  await testRouter.back('/trip/1');

  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('undo is gone after leaving the trip', async () => {
  await openTripToArrange();
  await press('Delete Tuesday, June 1, 2027');
  await press('Delete day');
  await testRouter.back('/');
  await press(/^Italy/);
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('the only day cannot be deleted; the app offers to delete the trip', async () => {
  await openApp();
  await createTrip();
  await addStay('Rome', 1);
  await press('Arrange days');
  await press('Delete Wednesday, June 2, 2027');
  await press('Delete day');

  await press('Delete Tuesday, June 1, 2027');
  await answerPrompt('Keep trip');
  expect(screen.getByRole('button', { name: 'Delete Tuesday, June 1, 2027' })).toBeOnTheScreen();

  await press('Delete Tuesday, June 1, 2027');
  await answerPrompt('Delete trip');
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();
});
