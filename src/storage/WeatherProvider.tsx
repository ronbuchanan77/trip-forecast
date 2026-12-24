import { openDatabaseSync } from 'expo-sqlite';
import { createContext, type ReactNode, use, useState } from 'react';

import { getJson } from '@/forecast/getJson';
import { fetchOpenMeteo } from '@/forecast/openMeteo';
import { fetchVisualCrossing } from '@/forecast/visualCrossing';
import { createWeatherService, type WeatherService } from '@/forecast/weatherService';

import { openWeatherStore } from './weatherStore';

const WeatherContext = createContext<WeatherService | null>(null);

export function WeatherProvider({ children }: { children: ReactNode }) {
  const [service] = useState(() =>
    createWeatherService({
      store: openWeatherStore(openDatabaseSync('weather.db')),
      providers: { openMeteo: fetchOpenMeteo, visualCrossing: fetchVisualCrossing },
      getJson,
      now: Date.now,
    }),
  );
  return <WeatherContext value={service}>{children}</WeatherContext>;
}

export function useWeatherService(): WeatherService {
  const service = use(WeatherContext);
  if (!service) throw new Error('useWeatherService must be used inside WeatherProvider');
  return service;
}
