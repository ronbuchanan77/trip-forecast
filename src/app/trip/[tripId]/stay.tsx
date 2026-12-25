import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Place } from '@/itinerary/location';
import { addStay } from '@/itinerary/stay';
import type { Trip } from '@/itinerary/trip';
import { AppSwitch } from '@/screens/AppSwitch';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { PlaceField } from '@/screens/PlaceField';
import { TextField } from '@/screens/TextField';
import { AppText, Button } from '@/screens/ui';
import { useTripStore } from '@/storage/TripStoreProvider';

const MAX_NIGHTS = 365;

export default function AddStayScreen() {
  const trip = useCurrentTrip();
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Add a stay' }} />
      {trip ? <AddStayForm trip={trip} /> : <TripMissing />}
    </ScrollView>
  );
}

function AddStayForm({ trip }: { trip: Trip }) {
  const store = useTripStore();
  const [place, setPlace] = useState<Place | null>(null);
  const [nights, setNights] = useState('1');
  const [nightsWrong, setNightsWrong] = useState(false);
  const [departureDay, setDepartureDay] = useState(true);

  if (!place) return <PlaceField value={null} onChange={setPlace} />;

  function save(chosen: Place) {
    const count = Number(nights);
    if (!Number.isInteger(count) || count < 1 || count > MAX_NIGHTS) return setNightsWrong(true);
    const days = addStay(trip.days, { place: chosen, nights: count, departureDay });
    store.saveItinerary(trip.id, { startDate: trip.startDate, days });
    router.back();
  }

  return (
    <>
      <PlaceField value={place} onChange={setPlace} />
      <TextField
        label="Nights"
        value={nights}
        onChangeText={(value) => {
          setNights(value);
          setNightsWrong(false);
        }}
        error={nightsWrong && `Enter a whole number of nights, from 1 to ${MAX_NIGHTS}`}
        keyboardType="number-pad"
        selectTextOnFocus
      />
      <View style={styles.switchRow}>
        <AppText style={styles.switchLabel}>Add departure day</AppText>
        <AppSwitch
          accessibilityLabel="Add departure day"
          value={departureDay}
          onValueChange={setDepartureDay}
        />
      </View>
      <Button title="Add stay" onPress={() => save(place)} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 12 },
  switchLabel: { flex: 1 },
});
