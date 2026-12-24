import { useTheme } from 'expo-router/react-navigation';
import { type ReactNode, useState } from 'react';
import { Animated, type LayoutRectangle, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { AppText } from './ui';

interface Props {
  /** Identifies this row's drag handle in tests. */
  gestureId: string;
  /** Another row is being dragged to this position. */
  isTarget: boolean;
  onLayout: (layout: LayoutRectangle) => void;
  onDrag: (distance: number) => void;
  /** The drag has finished. `null` means it was interrupted, so nothing should move. */
  onDrop: (distance: number | null) => void;
  children: ReactNode;
}

/** A card that follows the user's finger when dragged by its handle. */
export function DraggableRow({ gestureId, isTarget, onLayout, onDrag, onDrop, children }: Props) {
  const { colors } = useTheme();
  const [offset] = useState(() => new Animated.Value(0));
  const [dragging, setDragging] = useState(false);

  const pan = usePanGesture({
    testID: gestureId,
    disableReanimated: true,
    minDistance: 1, // take over before the page starts to scroll
    onActivate: () => setDragging(true),
    onUpdate: ({ translationY }) => {
      offset.setValue(translationY);
      onDrag(translationY);
    },
    onDeactivate: ({ translationY, canceled }) => {
      offset.setValue(0);
      setDragging(false);
      onDrop(canceled ? null : translationY);
    },
  });

  return (
    <Animated.View
      testID="arrange-row"
      onLayout={({ nativeEvent }) => onLayout(nativeEvent.layout)}
      style={[
        styles.row,
        { backgroundColor: colors.card, borderColor: isTarget ? colors.primary : colors.border },
        { transform: [{ translateY: offset }] },
        dragging && styles.dragging,
      ]}
    >
      <View style={styles.content}>{children}</View>
      <GestureDetector gesture={pan}>
        {/* Screen readers use the Move up and Move down buttons instead. */}
        <View collapsable={false} aria-hidden style={styles.handle}>
          <AppText style={styles.grip}>≡</AppText>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 2, borderRadius: 14 },
  dragging: { zIndex: 1, elevation: 8, opacity: 0.9 },
  content: { flex: 1, paddingTop: 14, paddingLeft: 16 },
  handle: { width: 52, alignItems: 'center', justifyContent: 'center' },
  grip: { fontSize: 28 },
});
