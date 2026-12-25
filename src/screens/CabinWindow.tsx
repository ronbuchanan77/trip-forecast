import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import type { Condition } from '@/forecast/weather';

import { Sky, WeatherArt } from './Sky';
import { usePalette } from './theme';

interface Props {
  /** What the sky is doing, or null to keep the blind down. */
  condition: Condition | null;
  width: number;
  height: number;
}

/** An aeroplane window looking out on one day's weather. The blind is down until it is known. */
export function CabinWindow({ condition, width, height }: Props) {
  const palette = usePalette();
  const [blind] = useState(() => new Animated.Value(condition ? 1 : 0));
  const open = condition !== null;

  useEffect(() => {
    let current = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => true)
      .then((still) => {
        if (!current) return;
        Animated.timing(blind, {
          toValue: open ? 1 : 0,
          duration: still ? 0 : 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    return () => {
      current = false;
      blind.stopAnimation();
    };
  }, [blind, open]);

  const lift = blind.interpolate({ inputRange: [0, 1], outputRange: [0, -height] });
  return (
    <View
      aria-hidden
      style={[
        styles.window,
        { width, height, borderRadius: width * 0.42, borderColor: palette.border },
      ]}
    >
      {condition && (
        <>
          <Sky condition={condition} />
          {/* On the web, only a positioned parent keeps this in front of the sky. */}
          <View>
            <WeatherArt condition={condition} size={width * 0.86} />
          </View>
        </>
      )}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.blind,
          { backgroundColor: palette.blind, transform: [{ translateY: lift }] },
        ]}
      >
        <View style={[styles.pull, { width: width * 0.36, backgroundColor: palette.blindEdge }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  blind: { alignItems: 'center', justifyContent: 'flex-end' },
  pull: { height: 4, borderRadius: 2, marginBottom: '22%' },
});
