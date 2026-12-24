import { router, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { arrangeTrips } from '@/itinerary/tripList';
import { stopsOf } from '@/itinerary/tripDates';
import { TripRow } from '@/screens/TripRow';
import { AppText, Button } from '@/screens/ui';
import { useToday } from '@/screens/useToday';
import { WeatherScroll } from '@/screens/WeatherScroll';
import { useTrips } from '@/storage/TripStoreProvider';

export default function TripListScreen() {
  const { upcoming, past } = arrangeTrips(useTrips(), useToday());

  return (
    <WeatherScroll
      stops={upcoming.flatMap(({ trip }) => stopsOf(trip))}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: 'Trips', headerRight: SettingsButton }} />
      {upcoming.length + past.length === 0 && <AppText style={styles.empty}>No trips yet</AppText>}
      {upcoming.map(({ trip, countdown }) => (
        <TripRow key={trip.id} trip={trip} countdown={countdown} />
      ))}
      <Button title="New trip" onPress={() => router.push('/trip/new')} />
      {past.length > 0 && (
        <AppText accessibilityRole="header" style={styles.heading}>
          Past
        </AppText>
      )}
      {past.map(({ trip }) => (
        <TripRow key={trip.id} trip={trip} />
      ))}
    </WeatherScroll>
  );
}

function SettingsButton() {
  return <Button title="Settings" kind="plain" onPress={() => router.push('/settings')} />;
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  empty: { textAlign: 'center', paddingVertical: 40 },
  heading: { fontSize: 20, fontWeight: '700', marginTop: 12 },
});
