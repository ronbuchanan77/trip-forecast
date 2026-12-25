import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { phoneToday } from '@/itinerary/calendarDate';
import { pickTextFile, shareJsonFile } from '@/storage/fileSharing';
import { readTripFile, TripFileError, writeTripFile } from '@/storage/tripFile';
import { useTrips, useTripStore } from '@/storage/TripStoreProvider';

import { FONT } from './theme';
import { AppText, Button, Card } from './ui';

/** Settings section for saving all trips to a file and adding trips from one. */
export function TripBackup() {
  const store = useTripStore();
  const trips = useTrips();
  const [result, setResult] = useState('');

  async function exportTrips() {
    setResult('');
    try {
      await shareJsonFile(`trip-forecast-${phoneToday()}.json`, writeTripFile(trips));
    } catch {
      setResult('Your trips could not be exported. Try again.');
    }
  }

  async function importTrips() {
    setResult('');
    try {
      const text = await pickTextFile();
      if (text === null) return;
      const drafts = readTripFile(text);
      store.addTrips(drafts);
      setResult(drafts.length === 1 ? '1 trip added.' : `${drafts.length} trips added.`);
    } catch (error) {
      setResult(
        error instanceof TripFileError
          ? error.message
          : 'This file could not be opened, so nothing was imported.',
      );
    }
  }

  return (
    <Card style={styles.section}>
      <AppText accessibilityRole="header" style={styles.heading}>
        Your trips
      </AppText>
      <AppText>
        Trips are kept only on this phone. Export them to a file to keep a backup or move them to
        another phone.
      </AppText>
      <Button title="Export trips" disabled={trips.length === 0} onPress={exportTrips} />
      {trips.length === 0 && <AppText>You have no trips to export yet.</AppText>}
      <Button title="Import trips" kind="quiet" onPress={importTrips} />
      <AppText muted style={styles.note}>Importing adds new copies. It never changes the trips already here.</AppText>
      {result !== '' && <AppText accessibilityRole="alert">{result}</AppText>}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  note: { fontSize: 15, lineHeight: 20 },
  heading: { fontFamily: FONT.signBold, fontSize: 24, lineHeight: 29 },
});
