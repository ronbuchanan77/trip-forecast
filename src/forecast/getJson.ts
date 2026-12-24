import type { GetJson } from './source';

const TIMEOUT_MS = 15_000;

export const getJson: GetJson = async (url) => {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: timeout.signal });
    if (!response.ok) throw new Error(`The weather service replied ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};
