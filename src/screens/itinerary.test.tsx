import { act, fireEvent, screen, testRouter, within } from 'expo-router/testing-library';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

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
async function openRomeAndFlorence() {
  await openApp();
  await createTrip();
  await addStay('Rome', 2);
  await addStay('Florence', 1);
}

test('inserting a day shows a preview, shifts later days, and can be undone', async () => {
  await openRomeAndFlorence();

  await press('Add a day after Wednesday, June 2, 2027');
  expect(screen.getByText('Trip ends Sat, Jun 5 instead of Fri, Jun 4')).toBeOnTheScreen();
  expect(screen.getByText('Florence: Thu, Jun 3 → Fri, Jun 4')).toBeOnTheScreen();
  expect(screen.getByText('Florence: Fri, Jun 4 → Sat, Jun 5')).toBeOnTheScreen();
  await press('Add day');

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

test('days can be added and deleted from their cards, with no separate mode', async () => {
  await openRomeAndFlorence();
  expect(screen.queryByRole('button', { name: 'Arrange days' })).toBeNull();
  for (const card of screen.getAllByTestId('day-card')) {
    expect(within(card).getByRole('button', { name: /^Add a day after / })).toBeOnTheScreen();
    expect(within(card).getByRole('button', { name: /^Delete / })).toBeOnTheScreen();
  }
});

test('cancelling the preview changes nothing', async () => {
  await openRomeAndFlorence();
  await press('Delete Tuesday, June 1, 2027');
  await press('Cancel');
  expect(dayRows()).toEqual(romeAndFlorence);
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('a day can be added before day 1 without changing the start date', async () => {
  await openRomeAndFlorence();
  await press('Add a day before Tuesday, June 1, 2027');
  await press('Add day');
  expect(dayRows()).toHaveLength(5);
  expect(dayRows()[0]).toBe('Tuesday, June 1, 2027, Rome');
});

test('deleting day 1 moves the other days earlier', async () => {
  await openRomeAndFlorence();
  await press('Delete Tuesday, June 1, 2027');
  expect(screen.getByText('Trip ends Thu, Jun 3 instead of Fri, Jun 4')).toBeOnTheScreen();
  await press('Delete day');
  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence',
    'Thursday, June 3, 2027, Florence',
  ]);
});

test('undo is gone after another edit', async () => {
  await openRomeAndFlorence();
  await press('Delete Tuesday, June 1, 2027');
  await press('Delete day');
  expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();

  await press('Tuesday, June 1, 2027, Rome');
  await press('Edit day');
  await user.type(screen.getByLabelText('Title (optional)'), 'Arrive');
  await press('Save');
  await testRouter.back('/trip/1');

  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('undo is gone after leaving the trip', async () => {
  await openRomeAndFlorence();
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
  await press('Delete Wednesday, June 2, 2027');
  await press('Delete day');

  await press('Delete Tuesday, June 1, 2027');
  await answerPrompt('Keep trip');
  expect(screen.getByRole('button', { name: 'Delete Tuesday, June 1, 2027' })).toBeOnTheScreen();

  await press('Delete Tuesday, June 1, 2027');
  await answerPrompt('Delete trip');
  expect(screen.getByText('No trips yet')).toBeOnTheScreen();
});

/** The Move up and Move down actions a screen reader offers on a day’s card. */
const actionsOn = (name: string) =>
  screen
    .getByRole('button', { name })
    .props.accessibilityActions.map((action: { label: string }) => action.label);

const moveUp = (name: string) =>
  fireEvent(screen.getByRole('button', { name }), 'accessibilityAction', {
    nativeEvent: { actionName: 'up' },
  });

test('days can be moved without dragging, and the move undone', async () => {
  await openRomeAndFlorence();
  expect(screen.queryByRole('button', { name: /^Move .* (up|down)$/ })).toBeNull();
  expect(actionsOn('Tuesday, June 1, 2027, Rome')).toEqual(['Move down']);
  expect(actionsOn('Friday, June 4, 2027, Florence')).toEqual(['Move up']);

  await moveUp('Thursday, June 3, 2027, Florence');
  // Touch and hold offers the same moves to anyone who can't drag.
  await fireEvent(screen.getByRole('button', { name: 'Wednesday, June 2, 2027, Florence' }), 'longPress');
  await answerPrompt('Move up');
  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Florence',
    'Wednesday, June 2, 2027, Rome',
    'Thursday, June 3, 2027, Rome',
    'Friday, June 4, 2027, Florence',
  ]);

  await press('Undo'); // only the latest move
  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence',
    'Thursday, June 3, 2027, Rome',
    'Friday, June 4, 2027, Florence',
  ]);
});

test('changing the start date moves the whole trip, and can be undone', async () => {
  await openRomeAndFlorence();
  await press('Change start date');
  await press('Next month');
  await press('Saturday, July 10, 2027');
  await press('Move trip');

  expect(dayRows()).toEqual([
    'Saturday, July 10, 2027, Rome',
    'Sunday, July 11, 2027, Rome',
    'Monday, July 12, 2027, Florence',
    'Tuesday, July 13, 2027, Florence',
  ]);

  await press('Undo');
  expect(dayRows()).toEqual(romeAndFlorence);
});

test('a trip with no days yet can still change its start date', async () => {
  await openApp();
  await createTrip();
  await press('Change start date');
  await press('Wednesday, June 2, 2027');
  await press('Move trip');
  expect(screen.getByText('Wed, Jun 2, 2027')).toBeOnTheScreen();
});

test('dragging a day by its handle drops it in a new position', async () => {
  await openRomeAndFlorence();
  const rows = screen.getAllByTestId('day-card');
  for (const [index, row] of rows.entries()) {
    const layout = { x: 0, y: index * 110, width: 300, height: 100 };
    await fireEvent(row, 'layout', { nativeEvent: { layout } });
  }

  // Drag June 1 down past the middle of June 3.
  await act(async () => {
    fireGestureHandler(getByGestureTestId('drag-2027-06-01'), [
      { state: State.BEGAN, translationY: 0 },
      { state: State.ACTIVE, translationY: 10 },
      { translationY: 200 },
      { state: State.END, translationY: 200 },
    ]);
  });

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Florence',
    'Thursday, June 3, 2027, Rome',
    'Friday, June 4, 2027, Florence',
  ]);
  expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();
});

test('several days can be added at once, and undone together', async () => {
  await openRomeAndFlorence();

  await press('Add a day after Wednesday, June 2, 2027');
  expect(screen.getByRole('button', { name: 'One day fewer' })).toBeDisabled();
  await press('One more day');
  await press('One more day');
  await press('One more day');
  await press('One day fewer');
  expect(screen.getByText('Add 3 days after Wed, Jun 2?')).toBeOnTheScreen();
  expect(screen.getByText('Trip ends Mon, Jun 7 instead of Fri, Jun 4')).toBeOnTheScreen();
  expect(screen.getByText('Florence: Thu, Jun 3 → Sun, Jun 6')).toBeOnTheScreen();
  await press('Add 3 days');
  expect(screen.getByText('3 days added')).toBeOnTheScreen();

  expect(dayRows()).toEqual([
    'Tuesday, June 1, 2027, Rome',
    'Wednesday, June 2, 2027, Rome',
    'Thursday, June 3, 2027, Rome',
    'Friday, June 4, 2027, Rome',
    'Saturday, June 5, 2027, Rome',
    'Sunday, June 6, 2027, Florence',
    'Monday, June 7, 2027, Florence',
  ]);

  await press('Undo');
  expect(dayRows()).toEqual(romeAndFlorence);
});

test('the number of days starts at one again each time', async () => {
  await openRomeAndFlorence();
  await press('Add a day after Friday, June 4, 2027');
  await press('One more day');
  await press('Cancel');
  await press('Add a day after Friday, June 4, 2027');
  expect(screen.getByRole('button', { name: 'Add day' })).toBeOnTheScreen();
});
