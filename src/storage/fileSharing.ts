import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/** Writes a JSON file and opens the share sheet, where the user chooses where it goes. */
export async function shareJsonFile(name: string, text: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/** Asks the user for a file and returns its text, or null if they close the picker. */
export async function pickTextFile(): Promise<string | null> {
  // Any type: phones often do not recognise a JSON file that came by email or a download.
  const picked = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return picked.canceled ? null : new File(picked.assets[0].uri).text();
}
