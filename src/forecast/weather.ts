/** From mildest to most severe. */
export const CONDITIONS = [
  'clear',
  'partlyCloudy',
  'cloudy',
  'fog',
  'drizzle',
  'rain',
  'snow',
  'ice',
  'thunderstorm',
] as const;

export type Condition = (typeof CONDITIONS)[number];

/** Weather for an hour or a day. Metric: °C, mm, km/h, and percentages 0–100. */
interface Weather {
  feelsLike: number | null;
  rainChance: number | null;
  rainAmount: number | null;
  wind: number | null;
  humidity: number | null;
  uv: number | null;
  condition: Condition | null;
}

export interface HourWeather extends Weather {
  temperature: number | null;
}

export interface DayWeather extends Weather {
  high: number | null;
  low: number | null;
  /** Local time at the location, `YYYY-MM-DDTHH:MM`. */
  sunrise: string | null;
  sunset: string | null;
}

const NO_WEATHER: Weather = {
  feelsLike: null,
  rainChance: null,
  rainAmount: null,
  wind: null,
  humidity: null,
  uv: null,
  condition: null,
};

export const NO_HOUR_WEATHER: HourWeather = { ...NO_WEATHER, temperature: null };

export const NO_DAY_WEATHER: DayWeather = {
  ...NO_WEATHER,
  high: null,
  low: null,
  sunrise: null,
  sunset: null,
};
