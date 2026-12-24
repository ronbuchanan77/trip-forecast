import type { Place } from '@/itinerary/location';

import type { GetJson } from './source';

interface Result {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  admin1?: string;
}

const SHORTEST_SEARCH = 2;

/** Finds places anywhere in the world by name. */
export async function searchPlaces(text: string, getJson: GetJson): Promise<Place[]> {
  const name = text.trim();
  if (name.length < SHORTEST_SEARCH) return [];

  const query = new URLSearchParams({ name, count: '10', language: 'en', format: 'json' });
  const reply = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${query}`)) as {
    results?: Result[];
  };
  return (reply.results ?? []).flatMap((result) =>
    result.timezone
      ? [
          {
            name: result.name,
            region: result.admin1 ?? null,
            // Some places, such as Hong Kong, come without a country.
            country: result.country ?? '',
            latitude: result.latitude,
            longitude: result.longitude,
            timeZone: result.timezone,
          },
        ]
      : [],
  );
}

/** "Springfield, Missouri, United States" */
export function placeLabel({ name, region, country }: Place): string {
  return [name, region, country].filter(Boolean).join(', ');
}
