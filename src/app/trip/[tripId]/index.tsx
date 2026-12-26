import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { type CalendarDate, shortDateRange } from '@/itinerary/calendarDate';
import { changeStartDate } from '@/itinerary/editDays';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay, endDate, stopsOf } from '@/itinerary/tripDates';
import { ArrangeDays } from '@/screens/ArrangeDays';
import { BottomBar } from '@/screens/BottomBar';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { DayRow } from '@/screens/DayRow';
import { Icon } from '@/screens/Icon';
import { StartDateSheet } from '@/screens/StartDateSheet';
import { FONT, usePalette } from '@/screens/theme';
import { AppText, Button, IconButton } from '@/screens/ui';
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
  const { link } = usePalette();
  const params = { tripId: trip.id };
  const dates = shortDateRange(trip.startDate, endDate(trip));

  function moveTrip(startDate: CalendarDate) {
    setChangingStart(false);
    if (startDate !== trip.startDate) apply(changeStartDate(trip, startDate), 'Trip moved');
  }

  function deleteTrip() {
    router.dismissTo('/');
    store.deleteTrip(trip.id);
  }

  const headerButtons = () => (
    <View style={styles.headerButtons}>
      {trip.days.length > 0 && (
        <IconButton icon="arrange" label="Arrange days" onPress={() => setArranging(true)} />
      )}
      <IconButton
        icon="edit"
        label="Edit"
        onPress={() => router.push({ pathname: '/trip/[tripId]/edit', params })}
      />
    </View>
  );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerRight: arranging ? undefined : headerButtons }} />
      <WeatherScroll stops={stopsOf(trip)} contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.name}>
            {trip.name}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change start date"
            accessibilityValue={{ text: dates }}
            onPress={() => setChangingStart(true)}
            style={({ pressed }) => [styles.dates, pressed && styles.pressed]}
          >
            <Icon name="calendar" color={link} size={20} />
            <AppText style={[styles.dateText, { color: link }]}>{dates}</AppText>
          </Pressable>
        </View>
        {trip.days.length === 0 && (
          <AppText muted style={styles.empty}>
            No days yet. Add your first stay.
          </AppText>
        )}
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
      </WeatherScroll>
      {changingStart && (
        <StartDateSheet
          startDate={trip.startDate}
          onCancel={() => setChangingStart(false)}
          onSave={moveTrip}
        />
      )}
      <BottomBar>
        {undo && (
          <View style={styles.undo}>
            <AppText accessibilityLiveRegion="polite" style={styles.undoMessage}>
              {undo.message}
            </AppText>
            <Button title="Undo" kind="plain" onPress={undo.restore} />
          </View>
        )}
        {arranging ? (
          <Button title="Done arranging" onPress={() => setArranging(false)} />
        ) : (
          <Button
            title="Add a stay"
            icon="add"
            onPress={() => router.push({ pathname: '/trip/[tripId]/stay', params })}
          />
        )}
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 12 },
  headerButtons: { flexDirection: 'row' },
  heading: { marginBottom: 4 },
  name: { fontFamily: FONT.signBold, fontSize: 36, lineHeight: 41 },
  dates: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  dateText: { flexShrink: 1, fontFamily: FONT.medium },
  pressed: { opacity: 0.6 },
  undo: { flexDirection: 'row', alignItems: 'center' },
  undoMessage: { flex: 1 },
  empty: { textAlign: 'center', paddingVertical: 32 },
});
