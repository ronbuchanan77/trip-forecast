import { router, Stack } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { shortDateRange } from '@/itinerary/calendarDate';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay, endDate } from '@/itinerary/tripDates';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { DayRow } from '@/screens/DayRow';
import { AppText, Button } from '@/screens/ui';
import { useLoadForecasts } from '@/screens/useForecast';
import { WeatherCredits } from '@/screens/WeatherCredits';

export default function TripSummaryScreen() {
  const trip = useCurrentTrip();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Trip' }} />
      {trip ? <TripSummary trip={trip} /> : <TripMissing />}
    </ScrollView>
  );
}

function TripSummary({ trip }: { trip: Trip }) {
  useLoadForecasts(trip.days.map((day, position) => ({ location: day.location, date: dateOfDay(trip, position) })));
  const params = { tripId: trip.id };
  return (
    <>
      <View style={styles.heading}>
        <View style={styles.title}>
          <AppText accessibilityRole="header" style={styles.name}>
            {trip.name}
          </AppText>
          <AppText>{shortDateRange(trip.startDate, endDate(trip))}</AppText>
        </View>
        <Button
          title="Edit"
          kind="plain"
          onPress={() => router.push({ pathname: '/trip/[tripId]/edit', params })}
        />
      </View>
      {trip.days.length === 0 && (
        <AppText style={styles.empty}>No days yet. Add your first stay.</AppText>
      )}
      {trip.days.map((day, position) => (
        <DayRow
          key={day.id}
          day={day}
          date={dateOfDay(trip, position)}
          location={day.location}
          onPress={() =>
            router.push({
              pathname: '/trip/[tripId]/day/[dayId]/edit',
              params: { ...params, dayId: day.id },
            })
          }
        />
      ))}
      {trip.days.length > 0 && <WeatherCredits />}
      <Button
        title="Add a stay"
        onPress={() => router.push({ pathname: '/trip/[tripId]/stay', params })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, gap: 2 },
  name: { fontSize: 24, fontWeight: '700' },
  empty: { textAlign: 'center', paddingVertical: 32 },
});
