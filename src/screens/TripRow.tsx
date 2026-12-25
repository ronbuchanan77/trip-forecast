import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { todayAt } from '@/forecast/availability';
import { longDate, shortDateRange } from '@/itinerary/calendarDate';
import type { Trip } from '@/itinerary/trip';
import { endDate, stopsOf } from '@/itinerary/tripDates';

import { FONT, usePalette } from './theme';
import { AppText, CardButton } from './ui';
import { useForecasts } from './useForecast';
import { describeStrip, WeatherStrip } from './WeatherStrip';
import { useWeatherText } from './weatherText';

const STRIP_DAYS = 5;

/** A trip in the list. Past trips have no countdown, and show no weather. */
export function TripRow({ trip, countdown }: { trip: Trip; countdown?: string }) {
  const ahead = countdown
    ? stopsOf(trip).filter(({ location, date }) => date >= todayAt(location.timeZone, new Date()))
    : [];
  const stops = ahead.slice(0, STRIP_DAYS);
  const forecasts = useForecasts(stops);
  const text = useWeatherText();

  const end = endDate(trip);
  const spokenDates =
    end === trip.startDate
      ? longDate(end)
      : `${longDate(trip.startDate)} to ${longDate(end)}`;
  return (
    <CardButton
      label={[trip.name, spokenDates, countdown].filter(Boolean).join(', ')}
      value={describeStrip({ stops, forecasts, text })}
      onPress={() => router.push({ pathname: '/trip/[tripId]', params: { tripId: trip.id } })}
    >
      <View style={styles.heading}>
        <AppText style={[styles.title, countdown ? styles.name : styles.pastName]}>
          {trip.name}
        </AppText>
        {countdown && <LuggageTag text={countdown} />}
      </View>
      <AppText muted>{shortDateRange(trip.startDate, end)}</AppText>
      {stops.length > 0 && (
        <WeatherStrip
          stops={stops}
          forecasts={forecasts}
          text={text}
          more={ahead.length - stops.length}
        />
      )}
    </CardButton>
  );
}

function LuggageTag({ text }: { text: string }) {
  const { accent, onAccent, card } = usePalette();
  return (
    <View style={[styles.tag, { backgroundColor: accent }]}>
      <View style={[styles.hole, { backgroundColor: card }]} />
      <AppText style={[styles.tagText, { color: onAccent }]}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 10 },
  title: { flexGrow: 1, flexShrink: 1, flexBasis: 150 },
  name: { fontFamily: FONT.signBold, fontSize: 30, lineHeight: 35 },
  pastName: { fontFamily: FONT.sign, fontSize: 21, lineHeight: 26 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 5,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
  },
  hole: { width: 8, height: 8, borderRadius: 4 },
  tagText: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20 },
});
