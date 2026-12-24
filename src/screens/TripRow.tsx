import { router } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import { Pressable, StyleSheet } from 'react-native';

import { longDate, shortDate } from '@/itinerary/calendarDate';
import type { Trip } from '@/itinerary/trip';

import { AppText } from './ui';

export function TripRow({ trip, countdown }: { trip: Trip; countdown?: string }) {
  const { colors } = useTheme();
  const spoken = [trip.name, longDate(trip.startDate), countdown].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={() => router.push({ pathname: '/trip/[tripId]/edit', params: { tripId: trip.id } })}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      <AppText style={styles.name}>{trip.name}</AppText>
      <AppText>{shortDate(trip.startDate)}</AppText>
      {countdown && <AppText>{countdown}</AppText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 4, borderWidth: 1, borderRadius: 14 },
  pressed: { opacity: 0.6 },
  name: { fontSize: 20, fontWeight: '600' },
});
