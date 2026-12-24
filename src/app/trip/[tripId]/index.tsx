import { router, Stack } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type CalendarDate, shortDateRange } from '@/itinerary/calendarDate';
import { changeStartDate } from '@/itinerary/editDays';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay, endDate, stopsOf } from '@/itinerary/tripDates';
import { ArrangeDays } from '@/screens/ArrangeDays';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { DayRow } from '@/screens/DayRow';
import { StartDateSheet } from '@/screens/StartDateSheet';
import { AppText, Button } from '@/screens/ui';
import { useItineraryEdits } from '@/screens/useItineraryEdits';
import { WeatherScroll } from '@/screens/WeatherScroll';
import { useTripStore } from '@/storage/TripStoreProvider';

export default function TripSummaryScreen() {
  const trip = useCurrentTrip();
  return (
    <>
      <Stack.Screen options={{ title: 'Trip' }} />
      {trip ? <TripSummary trip={trip} /> : <TripMissing />}
    </>
  );
}

function TripSummary({ trip }: { trip: Trip }) {
  const store = useTripStore();
  const { apply, undo } = useItineraryEdits(trip);
  const [arranging, setArranging] = useState(false);
  const [changingStart, setChangingStart] = useState(false);
  const params = { tripId: trip.id };

  function moveTrip(startDate: CalendarDate) {
    setChangingStart(false);
    if (startDate !== trip.startDate) apply(changeStartDate(trip, startDate), 'Trip moved');
  }

  function deleteTrip() {
    router.dismissTo('/');
    store.deleteTrip(trip.id);
  }

  return (
    <View style={styles.screen}>
      <WeatherScroll stops={stopsOf(trip)} contentContainerStyle={styles.content}>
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
        <View style={styles.actions}>
          {trip.days.length > 0 && (
            <Button
              title={arranging ? 'Done arranging' : 'Arrange days'}
              kind="plain"
              onPress={() => setArranging(!arranging)}
            />
          )}
          <Button
            title="Change start date"
            kind="plain"
            onPress={() => setChangingStart(true)}
          />
        </View>
        {arranging ? (
          <ArrangeDays trip={trip} onChange={apply} onDeleteTrip={deleteTrip} />
        ) : (
          trip.days.map((day, position) => (
            <DayRow
              key={day.id}
              day={day}
              date={dateOfDay(trip, position)}
              location={day.location}
              onPress={() =>
                router.push({
                  pathname: '/trip/[tripId]/day/[dayId]',
                  params: { ...params, dayId: day.id },
                })
              }
            />
          ))
        )}
        {!arranging && (
          <Button
            title="Add a stay"
            onPress={() => router.push({ pathname: '/trip/[tripId]/stay', params })}
          />
        )}
      </WeatherScroll>
      {changingStart && (
        <StartDateSheet
          startDate={trip.startDate}
          onCancel={() => setChangingStart(false)}
          onSave={moveTrip}
        />
      )}
      {undo && <UndoBar message={undo.message} onUndo={undo.restore} />}
    </View>
  );
}

function UndoBar({ message, onUndo }: { message: string; onUndo: () => void }) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.undo,
        { paddingBottom: bottom + 6, backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <AppText accessibilityLiveRegion="polite" style={styles.undoMessage}>
        {message}
      </AppText>
      <Button title="Undo" kind="plain" onPress={onUndo} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -20 },
  title: { flex: 1, gap: 2 },
  name: { fontSize: 24, fontWeight: '700' },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
    paddingLeft: 20,
    borderTopWidth: 1,
  },
  undoMessage: { flex: 1 },
  empty: { textAlign: 'center', paddingVertical: 32 },
});
