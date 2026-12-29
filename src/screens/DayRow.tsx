import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { type CalendarDate, longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Day } from '@/itinerary/trip';

import { CabinWindow } from './CabinWindow';
import { describeForecast, ForecastSummary, weatherIn } from './ForecastSummary';
import { FONT } from './theme';
import { AppText } from './ui';
import { useForecast } from './useForecast';
import { useWeatherText } from './weatherText';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  day: Day;
  date: CalendarDate;
  location: Location;
}

/** What a day's card shows. Tapping it opens the day. */
export function DayRow({ day, date, location, ...pressable }: Props) {
  const forecast = useForecast(location, date);
  const text = useWeatherText();
  return (
    <Pressable
      {...pressable}
      accessibilityRole="button"
      accessibilityLabel={[longDate(date), location.name, day.title].filter(Boolean).join(', ')}
      accessibilityValue={{ text: describeForecast(forecast, text) }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  pressed: { opacity: 0.6 },
  details: { flex: 1, gap: 2 },
  date: { fontFamily: FONT.medium, fontSize: 15, lineHeight: 20 },
  location: { fontFamily: FONT.sign, fontSize: 22, lineHeight: 27 },
});
