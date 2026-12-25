import { useRef, useState } from 'react';
import { Alert, type LayoutRectangle, StyleSheet, View } from 'react-native';

import { longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import {
  deleteDay,
  dropPosition,
  insertDayAfter,
  insertDayBeforeFirst,
  type Itinerary,
  moveDay,
  previewChange,
} from '@/itinerary/editDays';
import type { Trip } from '@/itinerary/trip';
import { dateOfDay } from '@/itinerary/tripDates';

import { ChangePreviewSheet } from './ChangePreviewSheet';
import { DraggableRow } from './DraggableRow';
import { FONT } from './theme';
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

/** The trip's days with controls to add, delete and reorder them. */
export function ArrangeDays({ trip, onChange, onDeleteTrip }: Props) {
  const [pending, setPending] = useState<Pending>();
  const [target, setTarget] = useState<number>();
  const layouts = useRef(new Map<number, LayoutRectangle>());

  /** Where the row at `from` would land if dropped now. */
  function dropAt(from: number, distance: number): number {
    const rows = trip.days.map(({ id }) => layouts.current.get(id));
    if (!rows.every((row) => row !== undefined)) return from; // not measured yet
    return dropPosition(
      rows.map(({ y, height }) => ({ top: y, height })),
      from,
      distance,
    );
  }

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

  const move = (from: number, to: number) => onChange(moveDay(trip, from, to), 'Day moved');

  const askToInsert = (next: Itinerary, title: string) =>
    setPending({ kind: 'insert', next, title });

  return (
    <>
      {trip.days.map((day, position) => {
        const date = dateOfDay(trip, position);
        return (
          <DraggableRow
            key={day.id}
            gestureId={`drag-${date}`}
            isTarget={position === target}
            onLayout={(layout) => layouts.current.set(day.id, layout)}
            onDrag={(distance) => {
              const to = dropAt(position, distance);
              setTarget(to === position ? undefined : to);
            }}
            onDrop={(distance) => {
              setTarget(undefined);
              const to = distance === null ? position : dropAt(position, distance);
              if (to !== position) move(position, to);
            }}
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
              {position > 0 && (
                <Button
                  title="Move up"
                  label={`Move ${longDate(date)} up`}
                  kind="plain"
                  onPress={() => move(position, position - 1)}
                />
              )}
              {position < trip.days.length - 1 && (
                <Button
                  title="Move down"
                  label={`Move ${longDate(date)} down`}
                  kind="plain"
                  onPress={() => move(position, position + 1)}
                />
              )}
              <Button
                title="Delete"
                label={`Delete ${longDate(date)}`}
                kind="danger"
                onPress={() => askToDelete(position)}
              />
            </View>
          </DraggableRow>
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
  day: { fontFamily: FONT.sign, fontSize: 20, lineHeight: 25 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -20 },
});
