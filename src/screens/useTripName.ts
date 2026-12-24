import { useState } from 'react';

/** The trip name being typed. `check` returns the tidied name, or null after asking for one. */
export function useTripName(initial = '') {
  const [value, setValue] = useState(initial);
  const [missing, setMissing] = useState(false);

  function check(): string | null {
    const name = value.trim();
    setMissing(!name);
    return name || null;
  }

  function onChange(next: string) {
    setValue(next);
    setMissing(false);
  }

  return { check, field: { value, missing, onChange } };
}
