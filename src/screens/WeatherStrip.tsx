import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import { shortWeekday } from '@/itinerary/calendarDate';
import type { Stop } from '@/itinerary/tripDates';

import { weatherIn } from './ForecastSummary';
import { AppText } from './ui';
import type { DayForecastView } from './useForecast';
import { CONDITION_TEXT, type WeatherText } from './weatherText';

interface Props {
  stops: Stop[];
  forecasts: DayForecastView[];
  text: WeatherText;
  /** Later days that did not fit. */
  more: number;
}

/** A few days of weather at a glance. Days with nothing to show stay visibly blank. */
export function WeatherStrip({ stops, forecasts, text, more }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.strip}>
      {stops.map(({ date }, index) => {
        const weather = weatherIn(forecasts[index]);
        const typical = typicalIn(forecasts[index]);
        return (
          <View
            key={date}
            style={[styles.day, typical && [styles.typical, { borderColor: colors.text }]]}
          >
            <AppText style={styles.small}>{shortWeekday(date)}</AppText>
            {typical ? (
              <AppText style={styles.typicalWord}>Typical</AppText>
            ) : (
              <AppText style={styles.icon}>
                {weather?.condition ? CONDITION_TEXT[weather.condition].icon : ' '}
              </AppText>
            )}
            <AppText style={!typical && styles.temperature}>
              {text.temperature(weather?.high ?? typical?.high ?? null)}
            </AppText>
          </View>
        );
      })}
      {more > 0 && <AppText style={styles.more}>{`+${more}`}</AppText>}
    </View>
  );
}

/** The strip in words, for screen readers. */
export function describeStrip({ stops, forecasts, text }: Omit<Props, 'more'>): string {
  return stops
    .map(({ date }, index) => {
      const weather = weatherIn(forecasts[index]);
      const typical = typicalIn(forecasts[index]);
      const facts = weather
        ? [weather.condition && CONDITION_TEXT[weather.condition].name, text.temperature(weather.high)]
        : [typical ? `typical ${text.temperature(typical.high)}` : 'no forecast'];
      return [shortWeekday(date), ...facts].filter(Boolean).join(', ');
    })
    .join('; ');
}

const typicalIn = (forecast: DayForecastView) =>
  forecast.kind === 'tooEarly' ? forecast.typical : null;

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 },
  day: { alignItems: 'center', minWidth: 50, padding: 4, borderWidth: 1, borderColor: 'transparent' },
  typical: { borderStyle: 'dashed', borderRadius: 8, opacity: 0.75 },
  typicalWord: { fontSize: 11, lineHeight: 26 },
  small: { fontSize: 13, opacity: 0.8 },
  icon: { fontSize: 20, lineHeight: 26 },
  temperature: { fontWeight: '600' },
  more: { opacity: 0.8 },
});
