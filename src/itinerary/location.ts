/** Somewhere the user can choose, before it is saved. */
export interface Place {
  name: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

/** A saved place. */
export interface Location extends Place {
  id: number;
}

/** "Rome, Lazio, Italy": enough to tell apart places that share a name. */
export function placeLabel({ name, region, country }: Place): string {
  return [name, region, country].filter(Boolean).join(', ');
}
