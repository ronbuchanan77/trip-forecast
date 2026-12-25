import type { GetJson } from './source';

const TIMEOUT_MS = 15_000;
/** Open-Meteo turns away too many requests at once from one internet address. */
const MOST_AT_ONCE = 2;

const queues = new Map<string, { running: number; waiting: (() => void)[] }>();

/** Fetches a reply, waiting its turn if the service already has enough to answer. */
export const getJson: GetJson = async (url) => {
  const { host } = new URL(url);
  const queue = queues.get(host) ?? { running: 0, waiting: [] };
  queues.set(host, queue);

  if (queue.running < MOST_AT_ONCE) queue.running += 1;
  else await new Promise<void>((resolve) => queue.waiting.push(resolve));
  try {
    return await fetchJson(url);
  } finally {
    // Hand the turn to the next request, or give it back.
    const next = queue.waiting.shift();
    if (next) next();
    else queue.running -= 1;
  }
};

async function fetchJson(url: string): Promise<unknown> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: timeout.signal });
    if (!response.ok) throw new Error(`The weather service replied ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
