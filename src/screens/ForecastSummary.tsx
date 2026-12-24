import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import type { DayWeather } from '@/forecast/weather';
import { dayAndMonth } from '@/itinerary/calendarDate';
import type { TypicalWeather } from '@/typical/typical';

import { AppText } from './ui';
import type { DayForecastView } from './useForecast';
import { CONDITION_TEXT, percent, rainyDays, useWeatherText, type WeatherText } from './weatherText';

const EARLY = 'Early outlook – likely to change';

/** One line of weather for a day, or a plain reason why there is none. */
export function ForecastSummary({ forecast }: { forecast: DayForecastView }) {
  const { temperature } = useWeatherText();
  const weather = weatherIn(forecast);
  if (!weather) {
    return (
      <>
        <AppText style={styles.note}>{reason(forecast)}</AppText>
        {forecast.kind === 'tooEarly' && forecast.typical && (
          <Typical typical={forecast.typical} />
        )}
      </>
    );
  }

  const { condition, high, low, rainChance } = weather;
  return (
    <>
      {forecast.kind === 'past' && <AppText style={styles.note}>Last forecast</AppText>}
      <View style={styles.line}>
        {condition && <AppText style={styles.icon}>{CONDITION_TEXT[condition].icon}</AppText>}
        <AppText style={styles.temperatures}>
          {temperature(high)} / {temperature(low)}
        </AppText>
        <AppText>Rain {percent(rainChance)}</AppText>
      </View>
      {forecast.kind === 'forecast' && forecast.early && (
        <AppText style={styles.note}>{EARLY}</AppText>
      )}
    </>
  );
}

/** Deliberately unlike a forecast: dashed, muted, no icon, and always the word "Typical". */
function Typical({ typical }: { typical: TypicalWeather }) {
  const { colors } = useTheme();
  const { temperature } = useWeatherText();
  return (
    <View style={[styles.typical, { borderColor: colors.text }]}>
      <AppText>{`Typical: ${temperature(typical.high)} / ${temperature(typical.low)}`}</AppText>
      {typical.rainShare !== null && (
        <AppText style={styles.typicalRain}>{rainyDays(typical.rainShare)}</AppText>
      )}
    </View>
  );
}

/** The same information as a sentence, for screen readers. */
export function describeForecast(
  forecast: DayForecastView,
  { temperature }: WeatherText,
): string {
  const weather = weatherIn(forecast);
  if (!weather) {
    if (forecast.kind !== 'tooEarly' || !forecast.typical) return reason(forecast);
    const { high, low, rainShare } = forecast.typical;
    const typical = [`high ${temperature(high)}`, `low ${temperature(low)}`];
    if (rainShare !== null) typical.push(rainyDays(rainShare).toLowerCase());
    return `${reason(forecast)}. Typical weather, not a forecast: ${typical.join(', ')}`;
  }

  const facts = [
    weather.condition && CONDITION_TEXT[weather.condition].name,
    `high ${temperature(weather.high)}`,
    `low ${temperature(weather.low)}`,
    weather.rainChance !== null && `${percent(weather.rainChance)} chance of rain`,
    forecast.kind === 'forecast' && forecast.early && EARLY,
  ];
  const sentence = facts.filter(Boolean).join(', ');
  return forecast.kind === 'past' ? `Last forecast: ${sentence}` : sentence;
}

export function weatherIn(forecast: DayForecastView): DayWeather | null {
  return 'weather' in forecast ? forecast.weather : null;
}

function reason(forecast: DayForecastView): string {
  switch (forecast.kind) {
    case 'loading':
      return 'Loading forecast…';
    case 'tooEarly':
      return `No forecast yet – expected around ${dayAndMonth(forecast.expected)}`;
    case 'past':
      return 'No forecast was saved';
    default:
      return 'Forecast unavailable';
  }
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 },
  icon: { fontSize: 22 },
  temperatures: { fontSize: 18, fontWeight: '600' },
  typical: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    opacity: 0.75,
  },
  typicalRain: { fontSize: 15 },
  note: { fontSize: 15, opacity: 0.8 },
});
