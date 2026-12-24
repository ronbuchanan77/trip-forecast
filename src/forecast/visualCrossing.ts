import type { Provider, SourceForecast } from './source';
import { type Condition, NO_DAY_WEATHER, NO_HOUR_WEATHER } from './weather';

const TIMELINE =
  'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline';

interface Reading {
  datetime: string;
  source?: string;
  feelslike?: number | null;
  humidity?: number | null;
  precip?: number | null;
  precipprob?: number | null;
  windspeed?: number | null;
  uvindex?: number | null;
  conditions?: string | null;
  icon?: string | null;
}

interface Hour extends Reading {
  temp?: number | null;
}

interface Day extends Reading {
  tempmax?: number | null;
  tempmin?: number | null;
  feelslikemax?: number | null;
  hours?: Hour[];
}

/**
 * Visual Crossing's free forecast, which needs no key.
 *
 * Never ask it for particular dates: past the end of its forecast it fills in
 * averages of past years, and without a key it does not mark them.
 */
export const fetchVisualCrossing: Provider = async ({ latitude, longitude }, getJson) => {
  const reply = (await getJson(
    `${TIMELINE}/${latitude},${longitude}?unitGroup=metric&include=days,hours&contentType=json`,
  )) as { days?: Day[] };
  if (!Array.isArray(reply?.days)) throw new Error('Visual Crossing sent no forecast');

  const forecast: SourceForecast = { days: {}, hours: {} };
  for (const day of reply.days.filter(isForecast)) {
    forecast.days[day.datetime] = {
      ...NO_DAY_WEATHER,
      ...shared(day),
      high: day.tempmax ?? null,
      low: day.tempmin ?? null,
      feelsLike: day.feelslikemax ?? null,
    };
    for (const hour of (day.hours ?? []).filter(isForecast)) {
      forecast.hours[`${day.datetime}T${hour.datetime.slice(0, 5)}`] = {
        ...NO_HOUR_WEATHER,
        ...shared(hour),
        temperature: hour.temp ?? null,
      };
    }
  }
  return [forecast];
};

/** Without a key, replies carry no `source`. With one, `stats` marks averages of past years. */
function isForecast({ source }: Reading): boolean {
  return source === undefined || ['fcst', 'obs', 'comb'].includes(source);
}

function shared(reading: Reading) {
  return {
    feelsLike: reading.feelslike ?? null,
    rainChance: reading.precipprob ?? null,
    rainAmount: reading.precip ?? null,
    wind: reading.windspeed ?? null,
    humidity: reading.humidity ?? null,
    uv: reading.uvindex ?? null,
    condition: condition(`${reading.conditions ?? ''} ${reading.icon ?? ''}`.toLowerCase()),
  };
}

/** Descriptions can combine several, such as "Rain, Overcast": the most severe comes first here. */
const WORDS: [RegExp, Condition][] = [
  [/thunder/, 'thunderstorm'],
  [/ice|freezing|hail|sleet/, 'ice'],
  [/snow/, 'snow'],
  [/rain|showers/, 'rain'],
  [/drizzle/, 'drizzle'],
  [/fog|mist/, 'fog'],
  [/overcast/, 'cloudy'],
  [/partially|partly/, 'partlyCloudy'],
  [/cloudy/, 'cloudy'],
  [/clear/, 'clear'],
];

function condition(description: string): Condition | null {
  return WORDS.find(([pattern]) => pattern.test(description))?.[1] ?? null;
}
