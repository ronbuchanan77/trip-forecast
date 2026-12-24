import { useTheme } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type TextProps } from 'react-native';

/** Text in the current light or dark theme's colour. */
export function AppText({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  return <Text style={[styles.text, { color: colors.text }, style]} {...props} />;
}

interface ButtonProps {
  title: string;
  /** What a screen reader says, when the title alone is not clear. */
  label?: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
}

export function Button({ title, label, onPress, kind = 'primary', disabled = false }: ButtonProps) {
  const { colors } = useTheme();
  const primary = kind === 'primary';
  const textColor = primary ? '#fff' : kind === 'danger' ? colors.notification : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

interface CardButtonProps {
  /** What a screen reader says for the whole card. */
  label: string;
  /** Detail a screen reader adds after the label. */
  value?: string;
  onPress: () => void;
  children: ReactNode;
}

/** A tappable card, used for rows in lists. */
export function CardButton({ label, value, onPress, children }: CardButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={value ? { text: value } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      {children}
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
  card: { padding: 16, gap: 4, borderWidth: 1, borderRadius: 14 },
  primary: { backgroundColor: '#0060df' },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  buttonText: { fontSize: 17, fontWeight: '600' },
});
