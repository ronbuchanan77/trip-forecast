import type { ReactNode } from 'react';
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from './Icon';
import { FONT, usePalette } from './theme';

interface AppTextProps extends TextProps {
  /** Supporting text, in a quieter colour. */
  muted?: boolean;
}

/** Text in the app's font and the current light or dark theme's colour. */
export function AppText({ style, muted = false, ...props }: AppTextProps) {
  const palette = usePalette();
  return (
    <Text style={[styles.text, { color: muted ? palette.muted : palette.text }, style]} {...props} />
  );
}

interface ButtonProps {
  title: string;
  /** What a screen reader says, when the title alone is not clear. */
  label?: string;
  onPress: () => void;
  /** `plain` is text alone; `quiet` is a tinted pill for actions beside others. */
  kind?: 'primary' | 'quiet' | 'plain' | 'danger';
  disabled?: boolean;
  /** Drawn before the title. */
  icon?: IconName;
}

export function Button({
  title,
  icon,
  label,
  onPress,
  kind = 'primary',
  disabled = false,
}: ButtonProps) {
  const palette = usePalette();
  const textColor = {
    primary: palette.onAccent,
    quiet: palette.link,
    plain: palette.link,
    danger: palette.danger,
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && { backgroundColor: palette.accent },
        kind === 'quiet' && [styles.quiet, { backgroundColor: palette.tint }],
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {icon && <Icon name={icon} color={textColor} size={22} />}
      <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  /** What a screen reader says. Use an icon only when its meaning is plain to everyone else. */
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export function IconButton({
  icon,
  label,
  onPress,
  danger = false,
  disabled = false,
}: IconButtonProps) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} color={danger ? palette.danger : palette.link} />
    </Pressable>
  );
}

/** A plain surface that groups related things. */
export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { card } = usePalette();
  return <View style={[styles.card, { backgroundColor: card }, style]}>{children}</View>;
}

interface CardButtonProps {
  /** What a screen reader says for the whole card. */
  label: string;
  /** Detail a screen reader adds after the label. */
  value?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** A tappable card, used for rows in lists. */
export function CardButton({ label, value, onPress, style, children }: CardButtonProps) {
  const { card } = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={value ? { text: value } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: card },
        style,
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: FONT.regular, fontSize: 17, lineHeight: 23 },
  button: {
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  quiet: { minHeight: 48, paddingHorizontal: 18 },
  card: { padding: 18, gap: 4, borderRadius: 22 },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  buttonText: { fontFamily: FONT.bold, fontSize: 17 },
});
