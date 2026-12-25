import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { longDate } from '@/itinerary/calendarDate';
import type { Place } from '@/itinerary/location';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay } from '@/itinerary/tripDates';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { PlaceField } from '@/screens/PlaceField';
import { TextField } from '@/screens/TextField';
import { FONT } from '@/screens/theme';
import { AppText, Button } from '@/screens/ui';
import { useTripStore } from '@/storage/TripStoreProvider';

export default function EditDayScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const trip = useCurrentTrip();
  const position = trip?.days.findIndex(({ id }) => id === Number(dayId)) ?? -1;
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Edit day' }} />
      {!trip && <TripMissing />}
      {trip && position === -1 && <AppText>This day no longer exists.</AppText>}
      {trip && position !== -1 && <EditDayForm trip={trip} position={position} />}
    </ScrollView>
  );
}

function EditDayForm({ trip, position }: { trip: Trip; position: number }) {
  const store = useTripStore();
  const day = trip.days[position];
  const [location, setLocation] = useState<Place>(day.location);
  const [title, setTitle] = useState(day.title);
  const [notes, setNotes] = useState(day.notes);

  function save() {
    // Once the user chooses where they are that day, the next stay must not take it over.
    const isDeparture = day.isDeparture && location === day.location;
    const edited = { ...day, location, title: title.trim(), notes: notes.trim(), isDeparture };
    store.saveItinerary(trip.id, {
      startDate: trip.startDate,
      days: trip.days.map((other) => (other === day ? edited : other)),
    });
    router.back();
  }

  return (
    <>
      <AppText accessibilityRole="header" style={styles.date}>
        {longDate(dateOfDay(trip, position))}
      </AppText>
      <PlaceField value={location} onChange={setLocation} />
      <TextField label="Title (optional)" value={title} onChangeText={setTitle} />
      <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
      <Button title="Save" onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  date: { fontFamily: FONT.signBold, fontSize: 28, lineHeight: 33 },
});
