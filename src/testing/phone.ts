import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { userEvent } from '@testing-library/react-native';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { openNodeDatabase } from './nodeDatabase';
import { serve } from './weatherServers';

/**
 * Helpers for tests that use the app as a person would. Storage is a real SQLite file and
 * today is fixed. A test file using these must also contain:
 *
 *   jest.mock('expo-sqlite', () => jest.requireActual('@/testing/phoneSqlite'));
 */
let folder: string;
const connections: { closeSync(): void }[] = [];

export function openPhoneDatabase(name: string) {
  const db = openNodeDatabase(join(folder, name));
  connections.push(db);
  return db;
}

export function setUpPhone({ now }: { now: Date }) {
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'trips-'));
    jest.spyOn(Alert, 'alert').mockImplementation();
    serve({}); // no network unless a test provides it
    jest.useFakeTimers({ now });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    connections.splice(0).forEach((connection) => connection.closeSync());
    rmSync(folder, { recursive: true });
  });
}

export const user = userEvent.setup();

export const openApp = () => renderRouter('./src/app');

export const press = (name: string | RegExp) =>
  user.press(screen.getByRole('button', { name }));

/** Presses a button in the phone's most recent confirmation prompt. */
export async function answerPrompt(button: string) {
  const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];
  await act(async () => buttons?.find(({ text }) => text === button)?.onPress?.());
}

/** Finds a place by name in the place search and chooses it. */
export async function pickPlace(name: string) {
  await user.type(screen.getByLabelText('Search for a place'), name);
  await user.press(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
}
