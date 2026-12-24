import type { Place } from '@/itinerary/location';

/** Stand-ins until the user can search for any place. */
export const BUILT_IN_PLACES: Place[] = [
  place('Rome', 'Lazio', 'Italy', 41.89193, 12.51133, 'Europe/Rome'),
  place('Florence', 'Tuscany', 'Italy', 43.77925, 11.24626, 'Europe/Rome'),
  place('Paris', 'Île-de-France', 'France', 48.85341, 2.3488, 'Europe/Paris'),
  place('London', 'England', 'United Kingdom', 51.50853, -0.12574, 'Europe/London'),
  place('New York', 'New York', 'United States', 40.71427, -74.00597, 'America/New_York'),
  place('Los Angeles', 'California', 'United States', 34.05223, -118.24368, 'America/Los_Angeles'),
  place('Tokyo', 'Tokyo', 'Japan', 35.6895, 139.69171, 'Asia/Tokyo'),
  place('Sydney', 'New South Wales', 'Australia', -33.86785, 151.20732, 'Australia/Sydney'),
];

function place(
  name: string,
  region: string,
  country: string,
  latitude: number,
  longitude: number,
  timeZone: string,
): Place {
  return { name, region, country, latitude, longitude, timeZone };
}
