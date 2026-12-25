import { Barlow_400Regular } from '@expo-google-fonts/barlow/400Regular';
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_600SemiBold } from '@expo-google-fonts/barlow/600SemiBold';
import { BarlowSemiCondensed_600SemiBold } from '@expo-google-fonts/barlow-semi-condensed/600SemiBold';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FONT, navigationTheme } from '@/screens/theme';
import { SettingsProvider } from '@/storage/SettingsProvider';
import { TripStoreProvider } from '@/storage/TripStoreProvider';
import { WeatherProvider } from '@/storage/WeatherProvider';

const FONTS = {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  BarlowSemiCondensed_600SemiBold,
  BarlowSemiCondensed_700Bold,
};

const HEADER = {
  headerShadowVisible: false,
  headerTitleStyle: { fontFamily: FONT.sign, fontSize: 20 },
  headerBackTitleStyle: { fontFamily: FONT.medium },
};

// Without this, a blank screen would show between the splash screen and the fonts loading.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = navigationTheme(useColorScheme() === 'dark');
  const [fontsLoaded, fontsFailed] = useFonts(FONTS);
  const ready = fontsLoaded || fontsFailed !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <TripStoreProvider>
        <SettingsProvider>
          <WeatherProvider>
            <GestureHandlerRootView>
              <Stack screenOptions={{ ...HEADER, headerStyle: { backgroundColor: theme.colors.background } }} />
            </GestureHandlerRootView>
          </WeatherProvider>
        </SettingsProvider>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
