import { type ReactNode, useState } from 'react';
import { Animated, type LayoutRectangle, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Icon } from './Icon';
import { usePalette } from './theme';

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
  const palette = usePalette();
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
        { backgroundColor: palette.card, borderColor: isTarget ? palette.accent : palette.card },
        { transform: [{ translateY: offset }] },
        dragging && styles.dragging,
      ]}
    >
      <GestureDetector gesture={pan}>
        {/* Screen readers use the day's Move up and Move down actions instead. */}
        <View collapsable={false} aria-hidden style={styles.handle}>
          <Icon name="grip" color={palette.muted} />
        </View>
      </GestureDetector>
      <View style={styles.content}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 2, borderRadius: 22 },
  dragging: { zIndex: 1, elevation: 8, opacity: 0.9 },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  handle: { width: 48, alignItems: 'center', justifyContent: 'center' },
});
