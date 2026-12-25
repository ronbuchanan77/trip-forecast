import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { FONT, usePalette } from './theme';
import { AppText } from './ui';

interface Props extends Omit<TextInputProps, 'style' | 'accessibilityLabel'> {
  label: string;
  error?: string | false;
}

/** A labelled text box, with an optional message saying what is wrong. */
export function TextField({ label, error, ...input }: Props) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        style={[
          styles.input,
          input.multiline && styles.multiline,
          { color: palette.text, borderColor: palette.border, backgroundColor: palette.card },
        ]}
        {...input}
      />
      {error && (
        <AppText accessibilityRole="alert" style={{ color: palette.danger }}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: FONT.bold },
  input: {
    minHeight: 52,
    fontFamily: FONT.regular,
    fontSize: 17,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  multiline: { minHeight: 120, paddingVertical: 12, textAlignVertical: 'top' },
});
