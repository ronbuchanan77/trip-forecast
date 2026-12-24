import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SettingsProvider } from '@/storage/SettingsProvider';
import { TripStoreProvider } from '@/storage/TripStoreProvider';
import { WeatherProvider } from '@/storage/WeatherProvider';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <TripStoreProvider>
        <SettingsProvider>
          <WeatherProvider>
            <GestureHandlerRootView>
              <Stack />
            </GestureHandlerRootView>
          </WeatherProvider>
        </SettingsProvider>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
