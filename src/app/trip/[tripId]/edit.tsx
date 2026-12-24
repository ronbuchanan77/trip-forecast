import { router, Stack } from 'expo-router';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import type { Trip } from '@/itinerary/trip';
import { NameField } from '@/screens/NameField';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { Button } from '@/screens/ui';
import { useTripName } from '@/screens/useTripName';
import { useTripStore } from '@/storage/TripStoreProvider';

export default function EditTripScreen() {
  const trip = useCurrentTrip();

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Edit trip' }} />
      {trip ? <EditTripForm trip={trip} /> : <TripMissing />}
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
          router.dismissTo('/');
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
