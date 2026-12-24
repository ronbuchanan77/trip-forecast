/**
 * Stand-ins for the phone's files, share sheet and file picker. A test using them must contain:
 *
 *   jest.mock('expo-file-system', () => jest.requireActual('@/testing/phoneFiles').fileSystem);
 *   jest.mock('expo-sharing', () => jest.requireActual('@/testing/phoneFiles').sharing);
 *   jest.mock('expo-document-picker', () => jest.requireActual('@/testing/phoneFiles').picker);
 */
const files = new Map<string, string>();
const shared: { name: string; text: string }[] = [];
let choice: string | null = null;

class File {
  uri: string;
  constructor(...parts: string[]) {
    this.uri = parts.join('/');
  }
  create({ overwrite = false } = {}) {
    if (files.has(this.uri) && !overwrite) throw new Error('File already exists');
    files.set(this.uri, '');
  }
  async write(text: string) {
    await null; // like the phone, finishes later: callers must wait
    files.set(this.uri, text);
  }
  async text() {
    const text = files.get(this.uri);
    if (text === undefined) throw new Error('No such file');
    return text;
  }
}

export const fileSystem = { File, Paths: { cache: 'file:///cache' } };

export const sharing = {
  isAvailableAsync: async () => true,
  shareAsync: async (uri: string) => {
    shared.push({ name: uri.split('/').pop()!, text: files.get(uri)! });
  },
};

export const picker = {
  getDocumentAsync: async () =>
    choice === null
      ? { canceled: true, assets: null }
      : { canceled: false, assets: [{ uri: choice, name: 'trips.json', lastModified: 0 }] },
};

/** The last file handed to the share sheet. */
export const lastShared = () => shared.at(-1);

/** The next file the user picks: its contents, or null to close the picker without choosing. */
export function willPick(text: string | null) {
  choice = text === null ? null : 'file:///cache/picked.json';
  if (text !== null) files.set('file:///cache/picked.json', text);
}
