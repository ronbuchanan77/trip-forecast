import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { type CalendarDate, longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import { placeLabel } from '@/itinerary/location';
import type { Trip } from '@/itinerary/trip';
import { stopsOf } from '@/itinerary/tripDates';
import { BottomBar } from '@/screens/BottomBar';
import { TripMissing, useCurrentTrip } from '@/screens/currentTrip';
import { DayFacts, HourList } from '@/screens/DayWeatherDetail';
import { ForecastHero, weatherIn } from '@/screens/ForecastSummary';
import { Icon } from '@/screens/Icon';
import { FONT, usePalette } from '@/screens/theme';
import { AppText, Card, IconButton } from '@/screens/ui';
import { useForecast, useHours } from '@/screens/useForecast';
import { WeatherScroll } from '@/screens/WeatherScroll';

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
  const stops = stopsOf(trip);
  const stop = stops[position];
  const forecast = useForecast(stop.location, stop.date);
  const hours = useHours(stop.location, stop.date);
  const weather = weatherIn(forecast);

  const previous = trip.days[position - 1];
  const next = trip.days[position + 1];
  const swipe = useSwipe({
    onLeft: () => next && show(next.id),
    onRight: () => previous && show(previous.id),
  });

  const editButton = () => (
    <IconButton
      icon="edit"
      label="Edit day"
      onPress={() =>
        router.push({
          pathname: '/trip/[tripId]/day/[dayId]/edit',
          params: { tripId: trip.id, dayId: day.id },
        })
      }
    />
  );

  return (
    <View style={styles.screen} {...swipe}>
      <Stack.Screen options={{ headerRight: editButton }} />
      <WeatherScroll stops={[stop]} contentContainerStyle={styles.content}>
        <View>
          <AppText accessibilityRole="header" style={styles.date}>
            {longDate(stop.date)}
          </AppText>
          <AppText muted>{placeLabel(stop.location)}</AppText>
          {day.title !== '' && <AppText style={styles.title}>{day.title}</AppText>}
        </View>
        <ForecastHero forecast={forecast} />
        {forecast.kind === 'tooEarly' && forecast.typical && (
          <AppText>
            {`Not a forecast. Average for this time of year, based on ${forecast.typical.firstYear}–${forecast.typical.lastYear}.`}
          </AppText>
        )}
        {weather && <DayFacts weather={weather} />}
        {day.notes !== '' && (
          <Card>
            <AppText style={styles.heading}>Notes</AppText>
            <AppText>{day.notes}</AppText>
          </Card>
        )}
        {weather && (
          <View style={styles.hours}>
            <AppText style={styles.heading}>Hour by hour</AppText>
            <HourList hours={hours} />
          </View>
        )}
      </WeatherScroll>
      <BottomBar>
        <View style={styles.pager}>
          <PagerButton
            label="Previous day"
            icon="back"
            date={previous && stops[position - 1].date}
            onPress={() => show(previous.id)}
          />
          <PagerButton
            label="Next day"
            icon="forward"
            date={next && stops[position + 1].date}
            onPress={() => show(next.id)}
          />
        </View>
      </BottomBar>
    </View>
  );
}

interface PagerButtonProps {
  label: string;
  icon: 'back' | 'forward';
  /** The date it leads to, or undefined at either end of the trip. */
  date: CalendarDate | undefined;
  onPress: () => void;
}

function PagerButton({ label, icon, date, onPress }: PagerButtonProps) {
  const { link } = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={date ? { text: longDate(date) } : undefined}
      disabled={!date}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pagerButton,
        icon === 'forward' && styles.forward,
        !date && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} color={link} />
      {date && (
        <AppText style={[styles.pagerText, { color: link }]}>{shortDateNoYear(date)}</AppText>
      )}
    </Pressable>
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
  date: { fontFamily: FONT.signBold, fontSize: 30, lineHeight: 36 },
  title: { fontFamily: FONT.bold, marginTop: 4 },
  heading: { fontFamily: FONT.signBold, fontSize: 24, lineHeight: 29 },
  hours: { gap: 10 },
  pager: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  pagerButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 48, minHeight: 48 },
  forward: { flexDirection: 'row-reverse' },
  pagerText: { fontFamily: FONT.medium },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
});
