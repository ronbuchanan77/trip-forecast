import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from './ui';

interface Props {
  value: string;
  /** Show that a name is needed. */
  missing: boolean;
  onChange: (value: string) => void;
}

export function NameField({ value, missing, onChange }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>Trip name</AppText>
      <TextInput
        accessibilityLabel="Trip name"
        value={value}
        onChangeText={onChange}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.card },
        ]}
      />
      {missing && (
        <AppText accessibilityRole="alert" style={{ color: colors.notification }}>
          Enter a trip name
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontWeight: '600' },
  input: { minHeight: 48, fontSize: 17, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
});
