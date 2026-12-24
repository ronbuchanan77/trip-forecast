import { screen } from 'expo-router/testing-library';

import { openApp, pickPlace, press, setUpPhone, user } from '@/testing/phone';
import { serve } from '@/testing/weatherServers';

jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));

setUpPhone({ now: new Date('2027-05-20T10:00:00Z') });

const forecast = {
  days: [
    {
      datetime: '2027-05-20', tempmax: 25, tempmin: 15, feelslikemax: 27, precipprob: 40, precip: 5.08,
      windspeed: 16.09, humidity: 60, uvindex: 7, conditions: 'Rain', sunrise: '05:42:10',
      hours: [
        { datetime: '09:00:00', temp: 20, precipprob: 10, windspeed: 8, conditions: 'Clear' },
        { datetime: '15:00:00', temp: 25, precipprob: 80, windspeed: 16.09, conditions: 'Rain' },
      ],
    },
    { datetime: '2027-05-21', tempmax: 30, tempmin: 20, conditions: 'Clear' },
  ],
};

async function openFirstDay() {
  await openApp();
  await press('New trip');
  await user.type(screen.getByLabelText('Trip name'), 'Italy');
  await press('Save');
  await press('Add a stay');
  await pickPlace('Rome');
  await press('Add stay');
  await press(/^Thursday, May 20/);
}

test('shows the full forecast for a day', async () => {
  serve({ visualCrossing: () => forecast });
  await openFirstDay();

  expect(screen.getByRole('header', { name: 'Thursday, May 20, 2027' })).toBeOnTheScreen();
  expect(screen.getByText('Rome, Lazio, Italy')).toBeOnTheScreen();
  for (const fact of [
    'Feels like, 27°',
    'Chance of rain, 40%',
    'Rain amount, 5.1 mm',
    'Wind, 16 km/h',
    'Humidity, 60%',
    'UV index, 7',
    'Sunset, –',
  ]) {
    expect(screen.getByLabelText(fact)).toBeOnTheScreen();
  }
});

test('lists each hour in the destination’s own time', async () => {
  serve({ visualCrossing: () => forecast });
  await openFirstDay();
  const hours = screen.getAllByLabelText(/^\d+ [AP]M, /).map((row) => row.props.accessibilityLabel);
  expect(hours).toEqual([
    '9 AM, Clear, 20°, 10% chance of rain, wind 8 km/h',
    '3 PM, Rain, 25°, 80% chance of rain, wind 16 km/h',
  ]);
});

test('says when a day has no hourly detail', async () => {
  serve({ visualCrossing: () => forecast });
  await openFirstDay();
  await press('Next day');
  expect(screen.getByRole('header', { name: 'Friday, May 21, 2027' })).toBeOnTheScreen();
  expect(screen.getByText('Hourly detail is not available for this day yet.')).toBeOnTheScreen();
});

test('moves between days and stops at the first and last', async () => {
  serve({ visualCrossing: () => forecast });
  await openFirstDay();
  expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled();

  await press('Next day');
  expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();

  await press('Previous day');
  expect(screen.getByRole('header', { name: 'Thursday, May 20, 2027' })).toBeOnTheScreen();
});

test('gives the same reason as the summary when there is no forecast', async () => {
  serve({});
  await openFirstDay();
  expect(screen.getByText('Forecast unavailable')).toBeOnTheScreen();
  expect(screen.queryByLabelText(/^Humidity/)).toBeNull();
});

test('shows notes, which can be edited from here', async () => {
  serve({ visualCrossing: () => forecast });
  await openFirstDay();
  await press('Edit day');
  await user.type(screen.getByLabelText('Notes (optional)'), 'Colosseum at 9');
  await press('Save');
  expect(screen.getByText('Colosseum at 9')).toBeOnTheScreen();
});
