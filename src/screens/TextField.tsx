import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { AppText } from './ui';

interface Props extends Omit<TextInputProps, 'style' | 'accessibilityLabel'> {
  label: string;
  error?: string | false;
}

/** A labelled text box, with an optional message saying what is wrong. */
export function TextField({ label, error, ...input }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        style={[
          styles.input,
          input.multiline && styles.multiline,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.card },
        ]}
        {...input}
      />
      {error && (
        <AppText accessibilityRole="alert" style={{ color: colors.notification }}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontWeight: '600' },
  input: { minHeight: 48, fontSize: 17, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  multiline: { minHeight: 120, paddingVertical: 12, textAlignVertical: 'top' },
});
