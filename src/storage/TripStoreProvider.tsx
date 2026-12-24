import { openDatabaseSync } from 'expo-sqlite';
import { createContext, type ReactNode, use, useState, useSyncExternalStore } from 'react';

import { openTripStore, type TripStore } from './tripStore';

const TripStoreContext = createContext<TripStore | null>(null);

export function TripStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => openTripStore(openDatabaseSync('trips.db')));
  return <TripStoreContext value={store}>{children}</TripStoreContext>;
}

export function useTripStore(): TripStore {
  const store = use(TripStoreContext);
  if (!store) throw new Error('useTripStore must be used inside TripStoreProvider');
  return store;
}

/** Every trip, kept up to date as trips change. */
export function useTrips() {
  const store = useTripStore();
  return useSyncExternalStore(store.subscribe, store.trips);
}
