import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, ScrollView, StyleSheet, View } from 'react-native';

import { longDate } from '@/itinerary/calendarDate';
import { placeLabel } from '@/itinerary/location';
import type { Trip } from '@/itinerary/trip';
import { stopsOf } from '@/itinerary/tripDates';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { DayFacts, HourList } from '@/screens/DayWeatherDetail';
import { ForecastSummary, weatherIn } from '@/screens/ForecastSummary';
import { AppText, Button } from '@/screens/ui';
import { useForecast, useHours, useLoadForecasts } from '@/screens/useForecast';
import { WeatherCredits } from '@/screens/WeatherCredits';

const SWIPE_DISTANCE = 60;

export default function DayDetailScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const trip = useCurrentTrip();
  const position = trip?.days.findIndex(({ id }) => id === Number(dayId)) ?? -1;
  return (
    <>
      <Stack.Screen options={{ title: 'Day' }} />
      {!trip && <TripMissing />}
      {trip && position === -1 && <AppText>This day no longer exists.</AppText>}
      {trip && position !== -1 && <DayDetail key={dayId} trip={trip} position={position} />}
    </>
  );
}

function DayDetail({ trip, position }: { trip: Trip; position: number }) {
  const day = trip.days[position];
  const stop = stopsOf(trip)[position];
  const forecast = useForecast(stop.location, stop.date);
  const hours = useHours(stop.location, stop.date);
  const weather = weatherIn(forecast);
  useLoadForecasts([stop]);

  const previous = trip.days[position - 1];
  const next = trip.days[position + 1];
  const swipe = useSwipe({
    onLeft: () => next && show(next.id),
    onRight: () => previous && show(previous.id),
  });

  return (
    <View style={styles.screen} {...swipe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <AppText accessibilityRole="header" style={styles.date}>
            {longDate(stop.date)}
          </AppText>
          <AppText>{placeLabel(stop.location)}</AppText>
          {day.title !== '' && <AppText style={styles.title}>{day.title}</AppText>}
        </View>
        <ForecastSummary forecast={forecast} />
        {forecast.kind === 'tooEarly' && forecast.typical && (
          <AppText>
            {`Not a forecast. Average for this time of year, based on ${forecast.typical.firstYear}–${forecast.typical.lastYear}.`}
          </AppText>
        )}
        {weather && <DayFacts weather={weather} />}
        {day.notes !== '' && (
          <View>
            <AppText style={styles.heading}>Notes</AppText>
            <AppText>{day.notes}</AppText>
          </View>
        )}
        <Button
          title="Edit day"
          kind="plain"
          onPress={() =>
            router.push({
              pathname: '/trip/[tripId]/day/[dayId]/edit',
              params: { tripId: trip.id, dayId: day.id },
            })
          }
        />
        {weather && (
          <View>
            <AppText style={styles.heading}>Hour by hour</AppText>
            <HourList hours={hours} />
          </View>
        )}
        <WeatherCredits />
      </ScrollView>
      <View style={styles.pager}>
        <Button
          title="‹ Previous"
          label="Previous day"
          kind="plain"
          disabled={!previous}
          onPress={() => show(previous.id)}
        />
        <Button
          title="Next ›"
          label="Next day"
          kind="plain"
          disabled={!next}
          onPress={() => show(next.id)}
        />
      </View>
    </View>
  );
}

const show = (dayId: number) => router.setParams({ dayId: String(dayId) });

/** Recognises sideways swipes, leaving up and down to scrolling. */
function useSwipe({ onLeft, onRight }: { onLeft: () => void; onRight: () => void }) {
  return useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) =>
          Math.abs(dx) > 20 && Math.abs(dx) > 2 * Math.abs(dy),
        onPanResponderRelease: (_, { dx }) => {
          if (dx < -SWIPE_DISTANCE) onLeft();
          if (dx > SWIPE_DISTANCE) onRight();
        },
      }).panHandlers,
    [onLeft, onRight],
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 18 },
  date: { fontSize: 22, fontWeight: '700' },
  title: { fontWeight: '600', marginTop: 4 },
  heading: { fontWeight: '700', marginBottom: 6 },
  pager: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 12 },
});
