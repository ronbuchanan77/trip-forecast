import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';

import type { ProviderResult } from '@/forecast/weatherService';
import { useWeatherService } from '@/storage/WeatherProvider';

import { FONT } from './theme';
import { AppText, Card } from './ui';
import { CreditLink, WeatherCredits } from './WeatherCredits';
import { timeAgo } from './weatherText';

const NAMES: Record<string, string> = {
  openMeteo: 'Open-Meteo',
  visualCrossing: 'Visual Crossing',
};

/** Settings section saying where the weather comes from and whether each provider is answering. */
export function WeatherSources() {
  const service = useWeatherService();
  const results = useSyncExternalStore(service.subscribe, service.providerResults);
  return (
    <Card style={styles.section}>
      <AppText accessibilityRole="header" style={styles.heading}>
        Weather sources
      </AppText>
      <AppText>
        The app combines several forecasts into one, so its numbers can differ from each source.
        Typical weather is an average of past years. Forecasts can be wrong: do not rely on them
        alone for safety.
      </AppText>
      {Object.entries(NAMES).map(([provider, name]) => (
        <AppText key={provider}>{`${name}: ${describe(results[provider])}`}</AppText>
      ))}
      <WeatherCredits />
      <CreditLink
        text="Open-Meteo’s licence, CC BY 4.0"
        url="https://creativecommons.org/licenses/by/4.0/"
      />
    </Card>
  );
}

function describe(result: ProviderResult | undefined): string {
  if (!result) return 'not asked since the app was opened';
  const outcome = result.outcome === 'ok' ? 'working' : 'did not answer';
  return `${outcome}, ${timeAgo(result.at, new Date())}`;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  heading: { fontFamily: FONT.signBold, fontSize: 24, lineHeight: 29 },
});
