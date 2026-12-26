import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from './theme';

/** Stays at the bottom of the screen, within reach of a thumb, while the rest scrolls. */
export function BottomBar({ children }: { children: ReactNode }) {
  const { card, border } = usePalette();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: card, borderColor: border, paddingBottom: Math.max(bottom, 10) },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: 10, paddingHorizontal: 20, gap: 4, borderTopWidth: StyleSheet.hairlineWidth },
});
