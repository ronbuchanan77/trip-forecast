import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'add'
  | 'arrange'
  | 'back'
  | 'calendar'
  | 'delete'
  | 'down'
  | 'edit'
  | 'forward'
  | 'grip'
  | 'remove'
  | 'settings'
  | 'up';

/** Outlines on a square of 24 units. */
const OUTLINES: Record<IconName, ReactNode> = {
  add: <Path d="M12 5V19M5 12H19" />,
  arrange: <Path d="M7 20V4M7 4L3.5 7.5M7 4L10.5 7.5M17 4V20M17 20L13.5 16.5M17 20L20.5 16.5" />,
  back: <Path d="M15 5L8 12L15 19" />,
  calendar: <Path d="M6 5H18A2 2 0 0 1 20 7V18A2 2 0 0 1 18 20H6A2 2 0 0 1 4 18V7A2 2 0 0 1 6 5ZM4 10H20M8 3V7M16 3V7" />,
  delete: <Path d="M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16" />,
  down: <Path d="M12 5V19M12 19L6 13M12 19L18 13" />,
  edit: <Path d="M4 20L5 15.5L16 4.5A2 2 0 0 1 19 4.5L19.5 5A2 2 0 0 1 19.5 8L8.5 19L4 20ZM14 6.5L17.5 10" />,
  forward: <Path d="M9 5L16 12L9 19" />,
  grip: <Path d="M5 9H19M5 15H19" />,
  remove: <Path d="M5 12H19" />,
  settings: (
    <>
      <Circle cx={12} cy={12} r={2.8} />
      <Circle cx={12} cy={12} r={6.6} />
      <Path d="M12 5.4V2.6M12 21.4V18.6M5.4 12H2.6M21.4 12H18.6M7.3 7.3L5.4 5.4M18.6 18.6L16.7 16.7M7.3 16.7L5.4 18.6M18.6 5.4L16.7 7.3" />
    </>
  ),
  up: <Path d="M12 19V5M12 5L6 11M12 5L18 11" />,
};

/** Decoration only: the control around it must say what it does. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {OUTLINES[name]}
    </Svg>
  );
}
