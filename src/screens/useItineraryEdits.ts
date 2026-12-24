import { useState } from 'react';

import type { Itinerary } from '@/itinerary/editDays';
import type { Trip } from '@/itinerary/trip';
import { useTrips, useTripStore } from '@/storage/TripStoreProvider';

/**
 * Saves changes to a trip's days and offers to undo the latest one. Undo lasts until anything
 * else is edited, or until the screen using this hook closes.
 */
export function useItineraryEdits(trip: Trip) {
  const store = useTripStore();
  const trips = useTrips();
  const [last, setLast] = useState<{ message: string; before: Trip; tripsAfter: Trip[] }>();

  function apply(next: Itinerary, message: string) {
    store.saveItinerary(trip.id, next);
    setLast({ message, before: trip, tripsAfter: store.trips() });
  }

  // Every edit produces a new trips list, so a different list means something else changed.
  const canUndo = last && last.tripsAfter === trips;
  const undo = canUndo && {
    message: last.message,
    restore: () => store.saveItinerary(trip.id, last.before),
  };

  return { apply, undo };
}
