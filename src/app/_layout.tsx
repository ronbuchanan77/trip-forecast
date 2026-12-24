import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { TripStoreProvider } from '@/storage/TripStoreProvider';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <TripStoreProvider>
        <GestureHandlerRootView>
          <Stack />
        </GestureHandlerRootView>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
