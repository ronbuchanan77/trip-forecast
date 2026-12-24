import { openDatabaseSync } from 'expo-sqlite';
import { createContext, type ReactNode, use, useState, useSyncExternalStore } from 'react';

import { openSettingsStore, type SettingsStore } from './settingsStore';

const SettingsContext = createContext<SettingsStore | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => openSettingsStore(openDatabaseSync('settings.db')));
  return <SettingsContext value={store}>{children}</SettingsContext>;
}

/** The chosen units, and a way to change them. */
export function useUnits() {
  const store = use(SettingsContext);
  if (!store) throw new Error('useUnits must be used inside SettingsProvider');
  return { units: useSyncExternalStore(store.subscribe, store.units), setUnits: store.setUnits };
}
