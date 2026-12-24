import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import {
  deleteDay,
  insertDayAfter,
  insertDayBeforeFirst,
  type Itinerary,
  previewChange,
} from '@/itinerary/editDays';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay } from '@/itinerary/tripDates';

import { ChangePreviewSheet } from './ChangePreviewSheet';
import { AppText, Button } from './ui';

interface Props {
  trip: Trip;
  onChange: (next: Itinerary, message: string) => void;
  onDeleteTrip: () => void;
}

interface Pending {
  kind: 'insert' | 'delete';
  next: Itinerary;
  title: string;
}

/** The trip's days with controls to add and delete them. */
export function ArrangeDays({ trip, onChange, onDeleteTrip }: Props) {
  const { colors } = useTheme();
  const [pending, setPending] = useState<Pending>();

  function askToDelete(position: number) {
    if (trip.days.length === 1) {
      Alert.alert('Delete the whole trip?', `This is the only day in “${trip.name}”.`, [
        { text: 'Keep trip', style: 'cancel' },
        { text: 'Delete trip', style: 'destructive', onPress: onDeleteTrip },
      ]);
      return;
    }
    const date = shortDateNoYear(dateOfDay(trip, position));
    setPending({ kind: 'delete', next: deleteDay(trip, position), title: `Delete ${date}?` });
  }

  function confirm({ kind, next }: Pending) {
    setPending(undefined);
    onChange(next, kind === 'insert' ? 'Day added' : 'Day deleted');
  }

  const askToInsert = (next: Itinerary, title: string) =>
    setPending({ kind: 'insert', next, title });

  return (
    <>
      {trip.days.map((day, position) => {
        const date = dateOfDay(trip, position);
        return (
          <View
            key={day.id}
            style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <AppText style={styles.day}>{`${shortDateNoYear(date)} · ${day.location.name}`}</AppText>
            {day.title !== '' && <AppText>{day.title}</AppText>}
            <View style={styles.actions}>
              {position === 0 && (
                <Button
                  title="Add before"
                  label={`Add a day before ${longDate(date)}`}
                  kind="plain"
                  onPress={() =>
                    askToInsert(insertDayBeforeFirst(trip), `Add a day before ${shortDateNoYear(date)}?`)
                  }
                />
              )}
              <Button
                title="Add after"
                label={`Add a day after ${longDate(date)}`}
                kind="plain"
                onPress={() =>
                  askToInsert(insertDayAfter(trip, position), `Add a day after ${shortDateNoYear(date)}?`)
                }
              />
              <Button
                title="Delete"
                label={`Delete ${longDate(date)}`}
                kind="danger"
                onPress={() => askToDelete(position)}
              />
            </View>
          </View>
        );
      })}
      {pending && (
        <ChangePreviewSheet
          title={pending.title}
          preview={previewChange(trip, pending.next)}
          confirm={
            pending.kind === 'insert'
              ? { title: 'Add day', kind: 'primary' }
              : { title: 'Delete day', kind: 'danger' }
          }
          onConfirm={() => confirm(pending)}
          onCancel={() => setPending(undefined)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { paddingTop: 14, paddingHorizontal: 16, borderWidth: 1, borderRadius: 14 },
  day: { fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -20 },
});
