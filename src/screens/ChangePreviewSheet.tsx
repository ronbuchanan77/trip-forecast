import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { shortDateNoYear } from '@/itinerary/calendarDate';
import type { ChangePreview } from '@/itinerary/editDays';

import { BottomSheet } from './BottomSheet';
import { AppText, Button } from './ui';

interface Props {
  title: string;
  preview: ChangePreview;
  confirm: { title: string; kind: 'primary' | 'danger' };
  onConfirm: () => void;
  onCancel: () => void;
  /** Choices that change the preview. */
  children?: ReactNode;
}

/** Shows which days an edit will move before it happens. */
export function ChangePreviewSheet({
  title,
  preview,
  confirm,
  onConfirm,
  onCancel,
  children,
}: Props) {
  const { oldEnd, newEnd, moved } = preview;
  return (
    <BottomSheet title={title} onClose={onCancel}>
      {children}
      <AppText>
        {`Trip ends ${shortDateNoYear(newEnd)} instead of ${shortDateNoYear(oldEnd)}`}
      </AppText>
      <ScrollView style={styles.moves} contentContainerStyle={styles.moveList}>
        {moved.length === 0 && <AppText>No other days move.</AppText>}
        {moved.map(({ day, from, to }) => (
          <AppText key={day.id}>
            {`${day.location.name}: ${shortDateNoYear(from)} → ${shortDateNoYear(to)}`}
          </AppText>
        ))}
      </ScrollView>
      <Button title={confirm.title} kind={confirm.kind} onPress={onConfirm} />
      <Button title="Cancel" kind="plain" onPress={onCancel} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  moves: { flexGrow: 0, flexShrink: 1 },
  moveList: { gap: 6 },
});
