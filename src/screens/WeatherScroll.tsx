import { useNetworkState } from 'expo-network';
import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import type { Stop } from '@/itinerary/tripDates';

import { usePalette } from './theme';
import { AppText } from './ui';
import { useWeatherRefresh } from './useWeatherRefresh';
import { WeatherCredits } from './WeatherCredits';
import { timeAgo } from './weatherText';

interface Props {
  /** The places and dates whose weather is shown. */
  stops: Stop[];
  contentContainerStyle: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * A scrolling screen that shows weather. Keeps it fresh, refreshes when pulled down,
 * says how old it is, and credits where it came from.
 */
export function WeatherScroll({ stops, contentContainerStyle, children }: Props) {
  const { refreshing, refresh, updatedAt, failed } = useWeatherRefresh(stops);
  const { link } = usePalette();
  const offline = useNetworkState().isConnected === false;

  const updated = updatedAt === null ? null : `updated ${timeAgo(updatedAt, new Date())}`;
  const status = offline
    ? ['Offline', updated].filter(Boolean).join(' – ')
    : [failed && 'Couldn’t update just now.', updated && capitalize(updated)].filter(Boolean).join(' ');

  return (
    <ScrollView
      testID="weather-scroll"
      contentContainerStyle={contentContainerStyle}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={link} colors={[link]} />
      }
    >
      {status !== '' && (
        <AppText muted accessibilityLiveRegion="polite" style={styles.status}>
          {status}
        </AppText>
      )}
      {children}
      {stops.length > 0 && <WeatherCredits />}
    </ScrollView>
  );
}

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

const styles = StyleSheet.create({ status: { fontSize: 14, lineHeight: 18 } });
