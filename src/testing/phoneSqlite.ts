import { openPhoneDatabase } from './phone';

/** Stands in for the `expo-sqlite` module in screen tests. */
export const openDatabaseSync = (name: string) => openPhoneDatabase(name);
