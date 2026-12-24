import { useLocalSearchParams } from 'expo-router';

import { useTrips } from '@/storage/TripStoreProvider';

import { AppText } from './ui';

/** The trip in the current screen's address, or undefined if it has been deleted. */
export function useCurrentTrip() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return useTrips().find(({ id }) => id === Number(tripId));
}

export function TripMissing() {
  return <AppText>This trip no longer exists.</AppText>;
}
