import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { longDate, shortDateRange } from '@/itinerary/calendarDate';
import type { Trip } from '@/itinerary/trip';
import { endDate } from '@/itinerary/tripDates';

import { AppText, CardButton } from './ui';

export function TripRow({ trip, countdown }: { trip: Trip; countdown?: string }) {
  const end = endDate(trip);
  const spokenDates =
    end === trip.startDate
      ? longDate(end)
      : `${longDate(trip.startDate)} to ${longDate(end)}`;
  return (
    <CardButton
      label={[trip.name, spokenDates, countdown].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/trip/[tripId]', params: { tripId: trip.id } })}
    >
      <AppText style={styles.name}>{trip.name}</AppText>
      <AppText>{shortDateRange(trip.startDate, end)}</AppText>
      {countdown && <AppText>{countdown}</AppText>}
    </CardButton>
  );
}

const styles = StyleSheet.create({ name: { fontSize: 20, fontWeight: '600' } });
