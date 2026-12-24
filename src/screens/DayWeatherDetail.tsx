import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import type { DayForecast } from '@/forecast/fetchForecast';
import type { DayWeather } from '@/forecast/weather';

import { AppText } from './ui';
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
    <View style={styles.facts}>
      {facts.map(([name, value]) => (
        <View key={name} accessible accessibilityLabel={`${name}, ${value}`} style={styles.fact}>
          <AppText style={styles.factName}>{name}</AppText>
          <AppText style={styles.factValue}>{value}</AppText>
        </View>
      ))}
    </View>
  );
}

export function HourList({ hours }: { hours: DayForecast['hours'] }) {
  const { colors } = useTheme();
  const { temperature, windSpeed } = useWeatherText();
  if (hours.length === 0) {
    return <AppText>Hourly detail is not available for this day yet.</AppText>;
  }
  return (
    <View>
      {hours.map(({ time, weather }) => {
        const condition = weather.condition && CONDITION_TEXT[weather.condition];
        const spoken = [
          clockTime(time),
          condition && condition.name,
          temperature(weather.temperature),
          weather.rainChance !== null && `${percent(weather.rainChance)} chance of rain`,
          weather.wind !== null && `wind ${windSpeed(weather.wind)}`,
        ];
        return (
          <View
            key={time}
            accessible
            accessibilityLabel={spoken.filter(Boolean).join(', ')}
            style={[styles.hour, { borderColor: colors.border }]}
          >
            <AppText style={styles.hourTime}>{clockTime(time)}</AppText>
            <AppText style={styles.hourIcon}>{condition ? condition.icon : ''}</AppText>
            <AppText style={styles.hourTemperature}>{temperature(weather.temperature)}</AppText>
            <AppText style={styles.hourDetail}>Rain {percent(weather.rainChance)}</AppText>
            <AppText style={styles.hourDetail}>{windSpeed(weather.wind)}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  fact: { width: '50%', gap: 2 },
  factName: { fontSize: 14, opacity: 0.8 },
  factValue: { fontSize: 19, fontWeight: '600' },
  hour: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hourTime: { minWidth: 58 },
  hourIcon: { minWidth: 28 },
  hourTemperature: { minWidth: 44, fontWeight: '600' },
  hourDetail: { fontSize: 15, flexGrow: 1, textAlign: 'right' },
});
