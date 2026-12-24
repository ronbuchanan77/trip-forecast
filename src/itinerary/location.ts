export interface Location {
  id: number;
  name: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

/** A place chosen from search, before it is saved. */
export type Place = Omit<Location, 'id'>;
