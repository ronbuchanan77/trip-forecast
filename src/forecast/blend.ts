import { type Condition, CONDITIONS, type DayWeather, type HourWeather } from './weather';

/** Blends one day's weather from several sources. Missing values are left out, never zero. */
export function blendDays(sources: DayWeather[]): DayWeather {
  return {
    ...blendShared(sources),
    high: median(sources.map(({ high }) => high)),
    low: median(sources.map(({ low }) => low)),
    // Calculated from the sun's position, so sources do not need blending.
    sunrise: present(sources.map(({ sunrise }) => sunrise))[0] ?? null,
    sunset: present(sources.map(({ sunset }) => sunset))[0] ?? null,
  };
}

/** Blends one hour's weather by the same rules as a day's. */
export function blendHours(sources: HourWeather[]): HourWeather {
  return {
    ...blendShared(sources),
    temperature: median(sources.map(({ temperature }) => temperature)),
  };
}

function blendShared(sources: (DayWeather | HourWeather)[]) {
  return {
    feelsLike: median(sources.map(({ feelsLike }) => feelsLike)),
    rainChance: average(sources.map(({ rainChance }) => rainChance)),
    rainAmount: median(sources.map(({ rainAmount }) => rainAmount)),
    wind: median(sources.map(({ wind }) => wind)),
    humidity: median(sources.map(({ humidity }) => humidity)),
    uv: median(sources.map(({ uv }) => uv)),
    condition: mostCommon(sources.map(({ condition }) => condition)),
  };
}

function present<T>(values: (T | null)[]): T[] {
  return values.filter((value) => value !== null);
}

function median(values: (number | null)[]): number | null {
  const sorted = present(values).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = sorted.length / 2;
  return (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2;
}

function average(values: (number | null)[]): number | null {
  const known = present(values);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
}

/** On a tie, the more severe condition wins. */
function mostCommon(values: (Condition | null)[]): Condition | null {
  const known = present(values);
  const count = (condition: Condition) => known.filter((value) => value === condition).length;
  const severity = (condition: Condition) => CONDITIONS.indexOf(condition);
  return known.sort((a, b) => count(b) - count(a) || severity(b) - severity(a))[0] ?? null;
}
