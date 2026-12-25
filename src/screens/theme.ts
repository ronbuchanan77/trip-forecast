import { DarkTheme, DefaultTheme, type Theme, useTheme } from 'expo-router/react-navigation';

/** One loaded font per weight. Set these instead of `fontWeight`, which Android would fake. */
export const FONT = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  bold: 'Barlow_600SemiBold',
  /** Names, dates and temperatures: the narrower cut used on road signs. */
  sign: 'BarlowSemiCondensed_600SemiBold',
  signBold: 'BarlowSemiCondensed_700Bold',
};

interface Palette {
  background: string;
  card: string;
  border: string;
  text: string;
  /** Supporting text. */
  muted: string;
  /** Links and quiet buttons. */
  link: string;
  /** Behind quiet buttons. */
  tint: string;
  danger: string;
  /** Windsock orange: the main action, and what is happening next. */
  accent: string;
  onAccent: string;
  /** A window with its blind down. */
  blind: string;
  blindEdge: string;
}

/** By day, a bright cabin above the clouds. */
const DAY: Palette = {
  background: '#E9F0F7',
  card: '#FFFFFF',
  border: '#CBD8E6',
  text: '#10264A',
  muted: '#4C6080',
  link: '#1B55AC',
  tint: '#DCE8F6',
  danger: '#B3261E',
  accent: '#FF8A3D',
  onAccent: '#10264A',
  blind: '#DDE5EE',
  blindEdge: '#A9B8CA',
};

/** After dark, the same cabin with its lights down. */
const NIGHT: Palette = {
  background: '#0B1932',
  card: '#152848',
  border: '#2C426A',
  text: '#EDF3FB',
  muted: '#A9BAD3',
  link: '#9CC5FF',
  tint: '#1F3761',
  danger: '#FFA59B',
  accent: '#FF9A55',
  onAccent: '#10264A',
  blind: '#243A5F',
  blindEdge: '#4B6490',
};

export function usePalette(): Palette {
  return useTheme().dark ? NIGHT : DAY;
}

/** The same colours for the parts drawn by the navigator. */
export function navigationTheme(dark: boolean): Theme {
  const base = dark ? DarkTheme : DefaultTheme;
  const { background, card, border, text, link, danger } = dark ? NIGHT : DAY;
  return {
    ...base,
    colors: { primary: link, background, card, text, border, notification: danger },
  };
}
