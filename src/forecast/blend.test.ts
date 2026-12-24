import { blendDays, blendHours } from './blend';
import { type DayWeather, type HourWeather, NO_DAY_WEATHER, NO_HOUR_WEATHER } from './weather';

const day = (values: Partial<DayWeather>): DayWeather => ({ ...NO_DAY_WEATHER, ...values });

test('temperatures use the middle value, so one odd source cannot skew them', () => {
  expect(blendDays([day({ high: 70 }), day({ high: 72 }), day({ high: 90 })]).high).toBe(72);
});

test('with an even number of sources, the middle two are averaged', () => {
  const sources = [day({ low: 10 }), day({ low: 20 }), day({ low: 12 }), day({ low: 13 })];
  expect(blendDays(sources).low).toBe(12.5);
});

test('rain chance is averaged', () => {
  const sources = [day({ rainChance: 20 }), day({ rainChance: 40 }), day({ rainChance: 90 })];
  expect(blendDays(sources).rainChance).toBe(50);
});

test('missing values are left out, not counted as zero', () => {
  const blended = blendDays([
    day({ high: 20, rainChance: 60 }),
    day({ high: null, rainChance: null }),
  ]);
  expect(blended.high).toBe(20);
  expect(blended.rainChance).toBe(60);
  expect(blended.wind).toBeNull();
});

test('a true zero is kept', () => {
  expect(blendDays([day({ high: 0, rainChance: 0 })])).toMatchObject({ high: 0, rainChance: 0 });
});

test('the most common condition wins', () => {
  const sources = [day({ condition: 'clear' }), day({ condition: 'clear' }), day({ condition: 'thunderstorm' })];
  expect(blendDays(sources).condition).toBe('clear');
});

test('when conditions tie, the more severe wins', () => {
  const sources = [day({ condition: 'rain' }), day({ condition: 'cloudy' })];
  expect(blendDays(sources).condition).toBe('rain');
});

test('sunrise and sunset come from the first source that has them', () => {
  const sources = [day({}), day({ sunrise: '2027-06-01T05:35' }), day({ sunrise: '2027-06-01T05:36' })];
  expect(blendDays(sources).sunrise).toBe('2027-06-01T05:35');
});

test('hours blend by the same rules as days', () => {
  const hour = (values: Partial<HourWeather>) => ({ ...NO_HOUR_WEATHER, ...values });
  const sources = [
    hour({ temperature: 10, rainChance: 0, condition: 'fog' }),
    hour({ temperature: 11, rainChance: 30, condition: 'rain' }),
    hour({ temperature: 30, rainChance: null, condition: 'rain' }),
  ];
  expect(blendHours(sources)).toMatchObject({ temperature: 11, rainChance: 15, condition: 'rain' });
});
