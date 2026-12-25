import { StyleSheet, View } from 'react-native';

import type { DayWeather } from '@/forecast/weather';
import { dayAndMonth } from '@/itinerary/calendarDate';
import type { TypicalWeather } from '@/typical/typical';

import { Sky, WeatherArt } from './Sky';
import { FONT, usePalette } from './theme';
import { AppText, Card } from './ui';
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
        <AppText muted style={styles.note}>{reason(forecast)}</AppText>
        {forecast.kind === 'tooEarly' && forecast.typical && (
          <Typical typical={forecast.typical} />
        )}
      </>
    );
  }

  const { high, low, rainChance } = weather;
  return (
    <>
      {forecast.kind === 'past' && <AppText muted style={styles.note}>Last forecast</AppText>}
      <View style={styles.line}>
        <AppText style={styles.temperatures}>
          {temperature(high)} / {temperature(low)}
        </AppText>
        <AppText>Rain {percent(rainChance)}</AppText>
      </View>
      {forecast.kind === 'forecast' && forecast.early && (
        <AppText muted style={styles.note}>{EARLY}</AppText>
      )}
    </>
  );
}

/** One day's weather filling the top of its own screen, as seen through a large window. */
export function ForecastHero({ forecast }: { forecast: DayForecastView }) {
  const { temperature } = useWeatherText();
  const weather = weatherIn(forecast);
  if (!weather) {
    return (
      <Card style={styles.noForecast}>
        <ForecastSummary forecast={forecast} />
      </Card>
    );
  }

  const { condition, high, low, rainChance } = weather;
  return (
    <View style={styles.hero}>
      <Sky condition={condition ?? 'cloudy'} deep />
      {condition && (
        <View style={styles.heroArt}>
          <WeatherArt condition={condition} size={160} />
        </View>
      )}
      {condition && <AppText style={styles.heroName}>{CONDITION_TEXT[condition]}</AppText>}
      <View>
        {forecast.kind === 'past' && <AppText style={styles.heroNote}>Last forecast</AppText>}
        <AppText style={styles.heroTemperatures}>
          {temperature(high)} / {temperature(low)}
        </AppText>
        <AppText style={styles.heroNote}>Rain {percent(rainChance)}</AppText>
        {forecast.kind === 'forecast' && forecast.early && (
          <AppText style={styles.heroNote}>{EARLY}</AppText>
        )}
      </View>
    </View>
  );
}

/** Deliberately unlike a forecast: dashed, muted, no icon, and always the word "Typical". */
function Typical({ typical }: { typical: TypicalWeather }) {
  const { muted } = usePalette();
  const { temperature } = useWeatherText();
  return (
    <View style={[styles.typical, { borderColor: muted }]}>
      <AppText muted>{`Typical: ${temperature(typical.high)} / ${temperature(typical.low)}`}</AppText>
      {typical.rainShare !== null && (
        <AppText muted style={styles.typicalRain}>{rainyDays(typical.rainShare)}</AppText>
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
    weather.condition && CONDITION_TEXT[weather.condition],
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
  temperatures: { fontFamily: FONT.sign, fontSize: 21, lineHeight: 26 },
  noForecast: { padding: 22 },
  hero: {
    minHeight: 290,
    padding: 24,
    gap: 24,
    borderRadius: 48,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  heroArt: { position: 'absolute', top: 12, right: 14 },
  heroName: { fontFamily: FONT.sign, fontSize: 24, lineHeight: 29, maxWidth: '50%', color: '#FFFFFF' },
  heroTemperatures: {
    fontFamily: FONT.signBold,
    fontSize: 60,
    lineHeight: 68,
    letterSpacing: -1,
    color: '#FFFFFF',
  },
  heroNote: { fontFamily: FONT.medium, color: '#FFFFFF' },
  typical: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
  },
  typicalRain: { fontSize: 15, lineHeight: 20 },
  note: { fontSize: 15, lineHeight: 20 },
});
