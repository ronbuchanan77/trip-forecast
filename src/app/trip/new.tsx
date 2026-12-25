import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { phoneToday } from '@/itinerary/calendarDate';
import { MonthCalendar } from '@/screens/MonthCalendar';
import { NameField } from '@/screens/NameField';
import { FONT } from '@/screens/theme';
import { AppText, Button, Card } from '@/screens/ui';
import { useTripName } from '@/screens/useTripName';
import { useTripStore } from '@/storage/TripStoreProvider';

export default function NewTripScreen() {
  const store = useTripStore();
  const name = useTripName();
  const [startDate, setStartDate] = useState(phoneToday);


  function save() {
    const validName = name.check();
    if (!validName) return;
    const trip = store.createTrip({ name: validName, startDate });
    router.replace({ pathname: '/trip/[tripId]', params: { tripId: trip.id } });
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'New trip' }} />
      <NameField {...name.field} />
      <AppText style={styles.label}>Start date</AppText>
      <Card style={styles.calendar}>
        <MonthCalendar selected={startDate} onSelect={setStartDate} />
      </Card>
      <Button title="Save" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  label: { fontFamily: FONT.bold, marginBottom: -10 },
  calendar: { padding: 10 },
});
