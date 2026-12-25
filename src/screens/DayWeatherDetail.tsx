import { StyleSheet, View } from 'react-native';

import type { DayForecast } from '@/forecast/fetchForecast';
import type { DayWeather } from '@/forecast/weather';

import { CabinWindow } from './CabinWindow';
import { FONT, usePalette } from './theme';
import { AppText, Card } from './ui';
import { clockTime, CONDITION_TEXT, percent, useWeatherText, wholeNumber } from './weatherText';

export function DayFacts({ weather }: { weather: DayWeather }) {
  const { temperature, rainfall, windSpeed } = useWeatherText();
  const facts = [
    ['Feels like', temperature(weather.feelsLike)],
    ['Chance of rain', percent(weather.rainChance)],
    ['Rain amount', rainfall(weather.rainAmount)],
    ['Wind', windSpeed(weather.wind)],
    ['Humidity', percent(weather.humidity)],
    ['UV index', wholeNumber(weather.uv)],
    ['Sunrise', clockTime(weather.sunrise)],
    ['Sunset', clockTime(weather.sunset)],
  ];
  return (
    <Card style={styles.facts}>
      {facts.map(([name, value]) => (
        <View key={name} accessible accessibilityLabel={`${name}, ${value}`} style={styles.fact}>
          <AppText muted style={styles.factName}>{name}</AppText>
          <AppText style={styles.factValue}>{value}</AppText>
        </View>
      ))}
    </Card>
  );
}

export function HourList({ hours }: { hours: DayForecast['hours'] }) {
  const { border } = usePalette();
  const { temperature, windSpeed } = useWeatherText();
  if (hours.length === 0) {
    return <AppText>Hourly detail is not available for this day yet.</AppText>;
  }
  return (
    <Card style={styles.hours}>
      {hours.map(({ time, weather }, index) => {
        const spoken = [
          clockTime(time),
          weather.condition && CONDITION_TEXT[weather.condition],
          temperature(weather.temperature),
          weather.rainChance !== null && `${percent(weather.rainChance)} chance of rain`,
          weather.wind !== null && `wind ${windSpeed(weather.wind)}`,
        ];
        return (
          <View
            key={time}
            accessible
            accessibilityLabel={spoken.filter(Boolean).join(', ')}
            style={[styles.hour, index > 0 && styles.nextHour, { borderColor: border }]}
          >
            <AppText style={styles.hourTime}>{clockTime(time)}</AppText>
            <CabinWindow condition={weather.condition} width={30} height={38} />
            <AppText style={styles.hourTemperature}>{temperature(weather.temperature)}</AppText>
            <AppText muted style={styles.hourDetail}>Rain {percent(weather.rainChance)}</AppText>
            <AppText muted style={styles.hourDetail}>{windSpeed(weather.wind)}</AppText>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 0, rowGap: 18 },
  fact: { width: '50%', gap: 2 },
  factName: { fontSize: 15, lineHeight: 20 },
  factValue: { fontFamily: FONT.sign, fontSize: 22, lineHeight: 27 },
  hours: { paddingVertical: 6, gap: 0 },
  hour: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 10,
    paddingVertical: 8,
  },
  nextHour: { borderTopWidth: StyleSheet.hairlineWidth },
  hourTime: { minWidth: 58 },
  hourTemperature: { minWidth: 40, fontFamily: FONT.sign, fontSize: 19 },
  hourDetail: { fontSize: 15, flexGrow: 1, textAlign: 'right' },
});
