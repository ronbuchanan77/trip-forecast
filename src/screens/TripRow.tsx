import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { todayAt } from '@/forecast/availability';
import { longDate, shortDateRange } from '@/itinerary/calendarDate';
import type { Trip } from '@/itinerary/trip';
import { endDate, stopsOf } from '@/itinerary/tripDates';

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
      <AppText style={styles.name}>{trip.name}</AppText>
      <AppText>{shortDateRange(trip.startDate, end)}</AppText>
      {countdown && <AppText>{countdown}</AppText>}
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

const styles = StyleSheet.create({ name: { fontSize: 20, fontWeight: '600' } });
