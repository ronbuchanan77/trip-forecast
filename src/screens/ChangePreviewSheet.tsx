import { useTheme } from 'expo-router/react-navigation';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { shortDateNoYear } from '@/itinerary/calendarDate';
import type { ChangePreview } from '@/itinerary/editDays';

import { AppText, Button } from './ui';

interface Props {
  title: string;
  preview: ChangePreview;
  confirm: { title: string; kind: 'primary' | 'danger' };
  onConfirm: () => void;
  onCancel: () => void;
}

/** Shows which days an edit will move before it happens. */
export function ChangePreviewSheet({ title, preview, confirm, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const { oldEnd, newEnd, moved } = preview;
  return (
    <Modal transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.card }]} accessibilityViewIsModal>
          <AppText accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: {
    maxHeight: '80%',
    padding: 20,
    paddingBottom: 36,
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { fontSize: 20, fontWeight: '700' },
  moves: { flexGrow: 0 },
  moveList: { gap: 6 },
});
