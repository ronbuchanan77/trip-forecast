import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import type { Trip } from '@/itinerary/trip';
import { NameField } from '@/screens/NameField';
import { AppText, Button } from '@/screens/ui';
import { useTripName } from '@/screens/useTripName';
import { useTrips, useTripStore } from '@/storage/TripStoreProvider';

export default function EditTripScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const trip = useTrips().find(({ id }) => id === Number(tripId));

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Edit trip' }} />
      {trip ? <EditTripForm trip={trip} /> : <AppText>This trip no longer exists.</AppText>}
    </ScrollView>
  );
}

function EditTripForm({ trip }: { trip: Trip }) {
  const store = useTripStore();
  const name = useTripName(trip.name);

  function save() {
    const validName = name.check();
    if (!validName) return;
    store.renameTrip(trip.id, validName);
    router.back();
  }

  function confirmDelete() {
    Alert.alert(`Delete “${trip.name}”?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          router.back();
          store.deleteTrip(trip.id);
        },
      },
    ]);
  }

  return (
    <>
      <NameField {...name.field} />
      <Button title="Save" onPress={save} />
      <Button title="Delete trip" kind="danger" onPress={confirmDelete} />
    </>
  );
}

const styles = StyleSheet.create({ content: { padding: 20, gap: 16 } });
