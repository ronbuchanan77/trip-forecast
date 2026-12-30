import { type ReactNode, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { Condition } from '@/forecast/weather';

/** Each sky from its highest point down to the horizon. */
const SKIES: Record<Condition, [top: string, horizon: string]> = {
  clear: ['#1A5CB8', '#83C6F4'],
  partlyCloudy: ['#2A66AE', '#A6CFEC'],
  cloudy: ['#465E7B', '#A7B8C9'],
  fog: ['#4C5B69', '#C0C9CE'],
  drizzle: ['#335A77', '#8DB4C4'],
  rain: ['#22395B', '#5B80A6'],
  snow: ['#40639A', '#D0E1F3'],
  ice: ['#226480', '#B9E1E8'],
  thunderstorm: ['#221D49', '#6A589C'],
};

interface SkyProps {
  condition: Condition;
  /** Stay close to the top colour, so that white text can be read anywhere on it. */
  deep?: boolean;
}

/** Fills its parent with the colour of the sky. */
export function Sky({ condition, deep = false }: SkyProps) {
  // On the web, ids are shared by the whole page, including screens that are hidden.
  const id = `sky${useId().replace(/\W/g, '')}`;
  const [top, horizon] = SKIES[condition];
  return (
    // The wrapper ignores the parent's padding; percentage sizes on the drawing itself do not.
    <View style={StyleSheet.absoluteFill} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2={deep ? '6' : '1'}>
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={horizon} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const SUN = '#FFC94D';
const WHITE = '#FFFFFF';
const HAZE = '#DCE6F0';
const STORM = '#A9B6CB';

/** Drawn on a square of 100 units, in shapes simple enough to read when small. */
const ART: Record<Condition, ReactNode> = {
  clear: <Sun x={50} y={50} r={24} />,
  partlyCloudy: (
    <>
      <Sun x={62} y={38} r={19} />
      <Cloud x={8} y={42} fill={WHITE} />
    </>
  ),
  cloudy: (
    <>
      <Cloud x={26} y={20} fill={STORM} />
      <Cloud x={6} y={38} fill={WHITE} />
    </>
  ),
  fog: (
    <G stroke={WHITE} strokeWidth={7} strokeLinecap="round">
      <Path d="M30 28H82" opacity={0.6} />
      <Path d="M14 44H66" />
      <Path d="M34 60H88" opacity={0.8} />
      <Path d="M18 76H62" opacity={0.6} />
    </G>
  ),
  drizzle: (
    <>
      <Sun x={64} y={30} r={16} />
      <Cloud x={10} y={24} fill={WHITE} />
      <Path d="M36 74L33 82M58 74L55 82" stroke={WHITE} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  rain: (
    <>
      <Cloud x={14} y={16} fill={HAZE} />
      <Path
        d="M34 66L27 84M52 66L45 84M70 66L63 84"
        stroke="#9FD4FF"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </>
  ),
  snow: (
    <>
      <Cloud x={14} y={14} fill={WHITE} />
      <G fill={WHITE}>
        <Circle cx={30} cy={70} r={4.5} />
        <Circle cx={50} cy={78} r={4.5} />
        <Circle cx={70} cy={70} r={4.5} />
        <Circle cx={38} cy={90} r={3.5} />
        <Circle cx={63} cy={92} r={3.5} />
      </G>
    </>
  ),
  ice: (
    <>
      <Cloud x={14} y={14} fill={WHITE} />
      <Path d="M26 64H38L32 90ZM44 64H56L50 82ZM62 64H74L68 94Z" fill="#D9F6FF" />
    </>
  ),
  thunderstorm: (
    <>
      <Cloud x={14} y={14} fill={STORM} />
      <Path d="M54 50L36 76H49L43 96L66 67H53L60 50Z" fill={SUN} />
    </>
  ),
};

/** The weather itself, as a picture. The words are left to whatever is around it. */
export function WeatherArt({ condition, size }: { condition: Condition; size: number }) {
  return (
    <Svg testID="weather-art" width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {ART[condition]}
    </Svg>
  );
}

function Sun({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <Circle cx={x} cy={y} r={r * 1.5} fill={SUN} opacity={0.25} />
      <Circle cx={x} cy={y} r={r} fill={SUN} />
    </>
  );
}

/** 72 units wide and 44 high, from its top left corner. */
function Cloud({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <G transform={`translate(${x} ${y})`} fill={fill}>
      <Circle cx={16} cy={29} r={15} />
      <Circle cx={36} cy={20} r={20} />
      <Circle cx={57} cy={29} r={15} />
      <Rect x={16} y={24} width={41} height={20} />
    </G>
  );
}
