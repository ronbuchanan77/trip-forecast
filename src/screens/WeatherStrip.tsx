import { StyleSheet, View } from 'react-native';

import { shortWeekday } from '@/itinerary/calendarDate';
import type { Stop } from '@/itinerary/tripDates';

import { CabinWindow } from './CabinWindow';
import { weatherIn } from './ForecastSummary';
import { FONT, usePalette } from './theme';
import { AppText } from './ui';
import type { DayForecastView } from './useForecast';
import { CONDITION_TEXT, type WeatherText } from './weatherText';

const WIDTH = 48;
const HEIGHT = 66;

interface Props {
  stops: Stop[];
  forecasts: DayForecastView[];
  text: WeatherText;
  /** Later days that did not fit. */
  more: number;
}

/** A few days of weather at a glance. Days with nothing to show stay visibly blank. */
export function WeatherStrip({ stops, forecasts, text, more }: Props) {
  const { muted } = usePalette();
  return (
    <View style={styles.strip}>
      {stops.map(({ date }, index) => {
        const weather = weatherIn(forecasts[index]);
        const typical = typicalIn(forecasts[index]);
        return (
          <View key={date} style={styles.day}>
            <AppText muted style={styles.small}>
              {shortWeekday(date)}
            </AppText>
            {typical ? (
              <View style={[styles.typical, { borderColor: muted }]}>
                <AppText muted style={styles.typicalWord}>
                  Typical
                </AppText>
              </View>
            ) : (
              <CabinWindow condition={weather?.condition ?? null} width={WIDTH} height={HEIGHT} />
            )}
            <AppText muted={!weather} style={weather ? styles.temperature : styles.noForecast}>
              {text.temperature(weather?.high ?? typical?.high ?? null)}
            </AppText>
          </View>
        );
      })}
      {more > 0 && <AppText muted style={styles.more}>{`+${more}`}</AppText>}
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
        ? [weather.condition && CONDITION_TEXT[weather.condition], text.temperature(weather.high)]
        : [typical ? `typical ${text.temperature(typical.high)}` : 'no forecast'];
      return [shortWeekday(date), ...facts].filter(Boolean).join(', ');
    })
    .join('; ');
}

const typicalIn = (forecast: DayForecastView) =>
  forecast.kind === 'tooEarly' ? forecast.typical : null;

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 14 },
  day: { alignItems: 'center', gap: 4 },
  typical: {
    minWidth: WIDTH,
    minHeight: HEIGHT,
    borderRadius: WIDTH * 0.42,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typicalWord: { fontFamily: FONT.medium, fontSize: 12, lineHeight: 16, paddingHorizontal: 3 },
  small: { fontFamily: FONT.medium, fontSize: 14, lineHeight: 18 },
  temperature: { fontFamily: FONT.sign, fontSize: 19 },
  noForecast: { fontFamily: FONT.regular },
  more: { fontFamily: FONT.medium },
});
