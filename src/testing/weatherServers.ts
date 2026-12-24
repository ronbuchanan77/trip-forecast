import { SAMPLE_PLACES } from './samplePlaces';

/** Stand-ins for the weather services, at the network boundary. */

type Reply = (url: URL) => unknown;

interface Servers {
  visualCrossing?: Reply;
  openMeteo?: Reply;
  pastWeather?: Reply;
  placeSearch?: Reply;
}

const HOSTS: Record<keyof Servers, string> = {
  visualCrossing: 'weather.visualcrossing.com',
  openMeteo: 'api.open-meteo.com',
  pastWeather: 'archive-api.open-meteo.com',
  placeSearch: 'geocoding-api.open-meteo.com',
};

/** Finds the sample places by the start of their name. */
const samplePlaceSearch: Reply = (url) => {
  const typed = url.searchParams.get('name')!.toLowerCase();
  return {
    results: SAMPLE_PLACES.filter(({ name }) => name.toLowerCase().startsWith(typed)).map(
      ({ region, timeZone, ...place }) => ({ ...place, admin1: region, timezone: timeZone }),
    ),
  };
};

/**
 * Answers requests with these servers. Any server left out is unreachable, except place
 * search, which knows the sample places unless it is replaced or set to undefined.
 */
export function serve(given: Servers) {
  const servers: Servers = { placeSearch: samplePlaceSearch, ...given };
  const requests: URL[] = [];
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input));
    requests.push(url);
    const name = (Object.keys(HOSTS) as (keyof Servers)[]).find((key) => HOSTS[key] === url.host);
    const reply = name && servers[name];
    if (!reply) throw new TypeError('Network request failed');
    return { ok: true, status: 200, json: async () => reply(url) } as Response;
  });
  return {
    requests,
    /** How many times a server was asked. */
    count: (name: keyof Servers) => requests.filter(({ host }) => host === HOSTS[name]).length,
  };
}

interface DayValues {
  high: number;
  low: number;
  rainChance?: number;
  conditions?: string;
}

/** A Visual Crossing reply. Temperatures are °C. */
export function visualCrossingDays(days: Record<string, DayValues>) {
  return {
    days: Object.entries(days).map(([datetime, { high, low, rainChance = 0, conditions = 'Clear' }]) => ({
      datetime,
      tempmax: high,
      tempmin: low,
      precipprob: rainChance,
      conditions,
      hours: [],
    })),
  };
}
