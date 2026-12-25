import { StyleSheet, View } from 'react-native';

import { type CalendarDate, longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Day } from '@/itinerary/trip';

import { CabinWindow } from './CabinWindow';
import { describeForecast, ForecastSummary, weatherIn } from './ForecastSummary';
import { FONT } from './theme';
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
      style={styles.row}
    >
      <CabinWindow condition={weatherIn(forecast)?.condition ?? null} width={62} height={86} />
      <View style={styles.details}>
        <AppText muted style={styles.date}>
          {shortDateNoYear(date)}
        </AppText>
        <AppText style={styles.location}>{location.name}</AppText>
        {day.title !== '' && <AppText>{day.title}</AppText>}
        <ForecastSummary forecast={forecast} />
      </View>
    </CardButton>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14 },
  details: { flex: 1, gap: 2 },
  date: { fontFamily: FONT.medium, fontSize: 15, lineHeight: 20 },
  location: { fontFamily: FONT.sign, fontSize: 22, lineHeight: 27 },
});
