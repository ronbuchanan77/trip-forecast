import { Switch, type SwitchProps } from 'react-native';

import { usePalette } from './theme';

/** A switch whose "on" colour matches the app. */
export function AppSwitch(props: SwitchProps) {
  const { accent, blindEdge } = usePalette();
  return (
    <Switch
      trackColor={{ true: accent, false: blindEdge }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={blindEdge}
      {...props}
    />
  );
}
