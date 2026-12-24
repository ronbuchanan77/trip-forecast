import { HORIZON_DAYS } from './availability';
import type { Provider, SourceForecast } from './source';
import { type Condition, NO_DAY_WEATHER, NO_HOUR_WEATHER } from './weather';

const MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'gem_seamless'];

const DAILY = {
  high: 'temperature_2m_max',
  low: 'temperature_2m_min',
  feelsLike: 'apparent_temperature_max',
  rainChance: 'precipitation_probability_max',
  rainAmount: 'precipitation_sum',
  wind: 'wind_speed_10m_max',
  humidity: 'relative_humidity_2m_mean',
  uv: 'uv_index_max',
};

const HOURLY = {
  temperature: 'temperature_2m',
  feelsLike: 'apparent_temperature',
  rainChance: 'precipitation_probability',
  rainAmount: 'precipitation',
  wind: 'wind_speed_10m',
  humidity: 'relative_humidity_2m',
  uv: 'uv_index',
};

type Column = (number | string | null)[] | undefined;
type Table = { time: string[] } & Record<string, Column>;

/** Several national weather models through Open-Meteo, each as its own source. */
export const fetchOpenMeteo: Provider = async ({ latitude, longitude, timeZone }, getJson) => {
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: timeZone,
    forecast_days: String(HORIZON_DAYS),
    models: MODELS.join(','),
    daily: [...Object.values(DAILY), 'weather_code', 'sunrise', 'sunset'].join(','),
    hourly: [...Object.values(HOURLY), 'weather_code'].join(','),
  });
  const reply = (await getJson(`https://api.open-meteo.com/v1/forecast?${query}`)) as {
    daily?: Table;
    hourly?: Table;
  };
  const { daily, hourly } = reply ?? {};
  if (!daily?.time || !hourly?.time) throw new Error('Open-Meteo sent no forecast');
  return MODELS.map((model) => readModel(model, daily, hourly)).filter(
    ({ days }) => Object.keys(days).length > 0,
  );
};

function readModel(model: string, daily: Table, hourly: Table): SourceForecast {
  const forecast: SourceForecast = { days: {}, hours: {} };
  const partDays = new Set<string>();

  hourly.time.forEach((time, row) => {
    const values = readRow(hourly, HOURLY, model, row);
    if (values.temperature === null) {
      partDays.add(time.slice(0, 10));
      return;
    }
    forecast.hours[time] = { ...NO_HOUR_WEATHER, ...values };
  });

  daily.time.forEach((date, row) => {
    // A high or low from half a day would be misleading.
    if (partDays.has(date)) return;
    forecast.days[date] = {
      ...NO_DAY_WEATHER,
      ...readRow(daily, DAILY, model, row),
      sunrise: text(daily[`sunrise_${model}`]?.[row]),
      sunset: text(daily[`sunset_${model}`]?.[row]),
    };
  });
  return forecast;
}

function readRow<Field extends string>(
  table: Table,
  columns: Record<Field, string>,
  model: string,
  row: number,
) {
  const numbers = Object.fromEntries(
    Object.entries<string>(columns).map(([field, column]) => [
      field,
      number(table[`${column}_${model}`]?.[row]),
    ]),
  ) as Record<Field, number | null>;
  return { ...numbers, condition: condition(number(table[`weather_code_${model}`]?.[row])) };
}

const number = (value: unknown) => (typeof value === 'number' ? value : null);
const text = (value: unknown) => (typeof value === 'string' ? value : null);

/** World Meteorological Organization weather codes. */
function condition(code: number | null): Condition | null {
  if (code === null) return null;
  if (code <= 1) return 'clear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55].includes(code)) return 'drizzle';
  if ([56, 57, 66, 67].includes(code)) return 'ice';
  if ([61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if (code >= 95) return 'thunderstorm';
  return null;
}
