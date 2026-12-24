import type { Condition } from '@/forecast/weather';

export const CONDITION_TEXT: Record<Condition, { icon: string; name: string }> = {
  clear: { icon: '☀️', name: 'Clear' },
  partlyCloudy: { icon: '⛅', name: 'Partly cloudy' },
  cloudy: { icon: '☁️', name: 'Cloudy' },
  fog: { icon: '🌫️', name: 'Fog' },
  drizzle: { icon: '🌦️', name: 'Drizzle' },
  rain: { icon: '🌧️', name: 'Rain' },
  snow: { icon: '❄️', name: 'Snow' },
  ice: { icon: '🧊', name: 'Ice' },
  thunderstorm: { icon: '⛈️', name: 'Thunderstorm' },
};

const MISSING = '–';

/** "77°" from a temperature in °C. */
export function temperature(celsius: number | null): string {
  return celsius === null ? MISSING : `${Math.round((celsius * 9) / 5 + 32)}°`;
}

/** "40%" */
export function percent(value: number | null): string {
  return value === null ? MISSING : `${Math.round(value)}%`;
}

/** "10 mph" from km/h. */
export function windSpeed(kilometresPerHour: number | null): string {
  return kilometresPerHour === null ? MISSING : `${Math.round(kilometresPerHour / 1.609344)} mph`;
}

/** "0.2 in" from millimetres. */
export function rainfall(millimetres: number | null): string {
  if (millimetres === null) return MISSING;
  const inches = millimetres / 25.4;
  if (inches === 0) return '0 in';
  return inches < 0.05 ? 'Under 0.1 in' : `${inches.toFixed(1)} in`;
}

export function wholeNumber(value: number | null): string {
  return value === null ? MISSING : String(Math.round(value));
}

/** "3 PM" from a local time such as "2027-05-20T15:00". Minutes appear only when there are some. */
export function clockTime(localTime: string | null): string {
  if (localTime === null) return MISSING;
  const [hour, minute] = localTime.slice(11, 16).split(':').map(Number);
  const minutes = minute === 0 ? '' : `:${String(minute).padStart(2, '0')}`;
  return `${hour % 12 || 12}${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "Rain on about 3 in 10 days" from a share of days, 0–1. */
export function rainyDays(share: number): string {
  const inTen = Math.round(share * 10);
  if (inTen === 0) return 'Rain on fewer than 1 in 10 days';
  if (inTen === 10) return 'Rain on almost every day';
  return `Rain on about ${inTen} in 10 days`;
}
