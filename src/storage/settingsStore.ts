import { migrate } from './migrate';
import type { SqlDatabase } from './sqlDatabase';

const MIGRATIONS = ['CREATE TABLE setting (name TEXT PRIMARY KEY, value TEXT NOT NULL)'];

export type Units = 'imperial' | 'metric';

export interface SettingsStore {
  units(): Units;
  setUnits(units: Units): void;
  subscribe(listener: () => void): () => void;
}

export function openSettingsStore(db: SqlDatabase): SettingsStore {
  migrate(db, MIGRATIONS);
  const [saved] = db.getAllSync<{ value: string }>('SELECT value FROM setting WHERE name = ?', [
    'units',
  ]);
  let units: Units = saved?.value === 'imperial' ? 'imperial' : 'metric';
  const listeners = new Set<() => void>();
  return {
    units: () => units,
    setUnits(next) {
      db.runSync('INSERT OR REPLACE INTO setting (name, value) VALUES (?, ?)', ['units', next]);
      units = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
