import { useTheme } from 'expo-router/react-navigation';
import { Pressable, StyleSheet, Text, type TextProps } from 'react-native';

/** Text in the current light or dark theme's colour. */
export function AppText({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  return <Text style={[styles.text, { color: colors.text }, style]} {...props} />;
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
}

export function Button({ title, onPress, kind = 'primary' }: ButtonProps) {
  const { colors } = useTheme();
  const primary = kind === 'primary';
  const textColor = primary ? '#fff' : kind === 'danger' ? colors.notification : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17 },
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: '#0060df' },
  pressed: { opacity: 0.6 },
  buttonText: { fontSize: 17, fontWeight: '600' },
});
