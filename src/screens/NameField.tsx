import { TextField } from './TextField';

interface Props {
  value: string;
  /** Show that a name is needed. */
  missing: boolean;
  onChange: (value: string) => void;
}

export function NameField({ value, missing, onChange }: Props) {
  return (
    <TextField
      label="Trip name"
      value={value}
      onChangeText={onChange}
      error={missing && 'Enter a trip name'}
    />
  );
}
