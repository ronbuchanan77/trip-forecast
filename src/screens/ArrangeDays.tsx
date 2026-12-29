import { Fragment, useRef, useState } from 'react';
import { Alert, type LayoutRectangle, Pressable, StyleSheet, View } from 'react-native';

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
import { Icon } from './Icon';
import { FONT, usePalette } from './theme';
import { AppText, IconButton } from './ui';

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

  /** The ways to move a day without dragging it. */
  function movesFrom(position: number) {
    return [
      { name: 'up', label: 'Move up', to: position - 1 },
      { name: 'down', label: 'Move down', to: position + 1 },
    ]
      .filter(({ to }) => to >= 0 && to < trip.days.length)
      .map(({ name, label, to }) => ({ name, label, run: () => move(position, to) }));
  }

  function askToMove(position: number) {
    const moves = movesFrom(position);
    if (moves.length === 0) return;
    Alert.alert(`Move ${shortDateNoYear(dateOfDay(trip, position))}`, undefined, [
      ...moves.map(({ label, run }) => ({ text: label, onPress: run })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }

  const askToInsert = (next: Itinerary, title: string) =>
    setPending({ kind: 'insert', next, title });

  return (
    <>
      <InsertButton
        label={`Add a day before ${longDate(trip.startDate)}`}
        onPress={() =>
          askToInsert(
            insertDayBeforeFirst(trip),
            `Add a day before ${shortDateNoYear(trip.startDate)}?`,
          )
        }
      />
      {trip.days.map((day, position) => {
        const date = dateOfDay(trip, position);
        return (
          <Fragment key={day.id}>
            <DraggableRow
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={[longDate(date), day.location.name, day.title].filter(Boolean).join(', ')}
                accessibilityHint="Touch and hold to move this day"
                accessibilityActions={movesFrom(position).map(({ name, label }) => ({ name, label }))}
                onAccessibilityAction={({ nativeEvent }) =>
                  movesFrom(position)
                    .find(({ name }) => name === nativeEvent.actionName)
                    ?.run()
                }
                onLongPress={() => askToMove(position)}
                style={styles.day}
              >
                <AppText muted style={styles.date}>
                  {shortDateNoYear(date)}
                </AppText>
                <AppText style={styles.place}>{day.location.name}</AppText>
                {day.title !== '' && <AppText>{day.title}</AppText>}
              </Pressable>
              <IconButton
                icon="delete"
                label={`Delete ${longDate(date)}`}
                danger
                onPress={() => askToDelete(position)}
              />
            </DraggableRow>
            <InsertButton
              label={`Add a day after ${longDate(date)}`}
              onPress={() =>
                askToInsert(insertDayAfter(trip, position), `Add a day after ${shortDateNoYear(date)}?`)
              }
            />
          </Fragment>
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

/** Sits in the gap where the new day would go. */
function InsertButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { tint, link, border } = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.insert, pressed && styles.pressed]}
    >
      <View style={[styles.line, { backgroundColor: border }]} />
      <View style={[styles.plus, { backgroundColor: tint }]}>
        <Icon name="add" color={link} size={18} />
      </View>
      <View style={[styles.line, { backgroundColor: border }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  day: { flex: 1, paddingVertical: 12 },
  date: { fontFamily: FONT.medium, fontSize: 15, lineHeight: 20 },
  place: { fontFamily: FONT.sign, fontSize: 20, lineHeight: 25 },
  // As tall as a finger needs, but overlapping the empty space around it.
  insert: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginVertical: -12 },
  line: { flex: 1, height: 1 },
  plus: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
