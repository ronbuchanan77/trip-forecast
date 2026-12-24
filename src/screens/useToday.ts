import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { type CalendarDate, phoneToday } from '@/itinerary/calendarDate';

const MINUTE_MS = 60 * 1000;

/** Today's date, updated when the user returns to the app and when midnight passes. */
export function useToday(): CalendarDate {
  return useSyncExternalStore(subscribe, phoneToday);
}

function subscribe(onChange: () => void) {
  const appState = AppState.addEventListener('change', onChange);
  const timer = setInterval(onChange, MINUTE_MS);
  return () => {
    appState.remove();
    clearInterval(timer);
  };
}
