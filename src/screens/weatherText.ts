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
