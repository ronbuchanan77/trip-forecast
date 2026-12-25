import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONT, usePalette } from './theme';
import { AppText } from './ui';

interface Props {
  title: string;
  /** Called when the user backs out, for example with Android's back button. */
  onClose: () => void;
  children: ReactNode;
}

/** A panel that slides up over the screen to ask one thing. */
export function BottomSheet({ title, onClose, children }: Props) {
  const { card } = usePalette();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: card, paddingBottom: bottom + 16 }]}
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
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(7, 18, 40, 0.6)' },
  sheet: {
    maxHeight: '85%',
    padding: 24,
    gap: 12,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  title: { fontFamily: FONT.signBold, fontSize: 26, lineHeight: 31 },
});
