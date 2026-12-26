import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { arrangeTrips } from '@/itinerary/tripList';
import { stopsOf } from '@/itinerary/tripDates';
import { TripRow } from '@/screens/TripRow';
import { BottomBar } from '@/screens/BottomBar';
import { CabinWindow } from '@/screens/CabinWindow';
import { FONT } from '@/screens/theme';
import { AppText, Button, IconButton } from '@/screens/ui';
import { useToday } from '@/screens/useToday';
import { WeatherScroll } from '@/screens/WeatherScroll';
import { useTrips } from '@/storage/TripStoreProvider';

export default function TripListScreen() {
  const { upcoming, past } = arrangeTrips(useTrips(), useToday());

  const empty = upcoming.length + past.length === 0;

  return (
    <View style={styles.screen}>
      <WeatherScroll
        stops={upcoming.flatMap(({ trip }) => stopsOf(trip))}
        contentContainerStyle={styles.content}
      >
        <Stack.Screen options={{ title: 'Trips', headerRight: SettingsButton }} />
        {empty && <NoTrips />}
        {upcoming.map(({ trip, countdown }) => (
          <TripRow key={trip.id} trip={trip} countdown={countdown} />
        ))}
        {empty && <NewTripButton />}
        {past.length > 0 && (
          <AppText accessibilityRole="header" style={styles.heading}>
            Past
          </AppText>
        )}
        {past.map(({ trip }) => (
          <TripRow key={trip.id} trip={trip} />
        ))}
      </WeatherScroll>
      {!empty && (
        <BottomBar>
          <NewTripButton />
        </BottomBar>
      )}
    </View>
  );
}

function NewTripButton() {
  return <Button title="New trip" icon="add" onPress={() => router.push('/trip/new')} />;
}

function NoTrips() {
  return (
    <View style={styles.empty}>
      <View style={styles.windows}>
        <CabinWindow condition="partlyCloudy" width={76} height={106} />
        <CabinWindow condition="clear" width={76} height={106} />
        <CabinWindow condition="rain" width={76} height={106} />
      </View>
      <AppText style={styles.emptyTitle}>No trips yet</AppText>
      <AppText muted style={styles.emptyText}>
        Add where you are going and when, and see the weather for every day of it.
      </AppText>
    </View>
  );
}

function SettingsButton() {
  return <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 16 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  windows: { flexDirection: 'row', gap: 14, marginBottom: 20 },
  emptyTitle: { fontFamily: FONT.signBold, fontSize: 30, lineHeight: 36 },
  emptyText: { textAlign: 'center', maxWidth: 300 },
  heading: { fontFamily: FONT.signBold, fontSize: 24, lineHeight: 29, marginTop: 12 },
});
