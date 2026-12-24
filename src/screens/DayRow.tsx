import { StyleSheet } from 'react-native';

import { type CalendarDate, longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Day } from '@/itinerary/trip';

import { describeForecast, ForecastSummary } from './ForecastSummary';
import { AppText, CardButton } from './ui';
import { useForecast } from './useForecast';
import { useWeatherText } from './weatherText';

interface Props {
  day: Day;
  date: CalendarDate;
  location: Location;
  onPress: () => void;
}

/** One day in the trip summary. */
export function DayRow({ day, date, location, onPress }: Props) {
  const forecast = useForecast(location, date);
  const text = useWeatherText();
  return (
    <CardButton
      label={[longDate(date), location.name, day.title].filter(Boolean).join(', ')}
      value={describeForecast(forecast, text)}
      onPress={onPress}
    >
      <AppText style={styles.date}>{shortDateNoYear(date)}</AppText>
      <AppText style={styles.location}>{location.name}</AppText>
      {day.title !== '' && <AppText>{day.title}</AppText>}
      <ForecastSummary forecast={forecast} />
    </CardButton>
  );
}

const styles = StyleSheet.create({
  date: { fontSize: 15, opacity: 0.8 },
  location: { fontSize: 18, fontWeight: '600' },
});
