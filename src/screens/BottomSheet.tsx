import { useTheme } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './ui';

interface Props {
  title: string;
  /** Called when the user backs out, for example with Android's back button. */
  onClose: () => void;
  children: ReactNode;
}

/** A panel that slides up over the screen to ask one thing. */
export function BottomSheet({ title, onClose, children }: Props) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: bottom + 16 }]}
        >
          <AppText accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: {
    maxHeight: '85%',
    padding: 20,
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { fontSize: 20, fontWeight: '700' },
});
