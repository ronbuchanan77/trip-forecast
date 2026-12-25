import { getJson } from './getJson';

/** A network whose replies wait until they are released, oldest first. */
function slowNetwork() {
  const waiting: { url: string; reply: (response: Partial<Response>) => void }[] = [];
  jest.spyOn(globalThis, 'fetch').mockImplementation(
    (input) =>
      new Promise((resolve) => {
        waiting.push({ url: String(input), reply: (response) => resolve(response as Response) });
      }),
  );
  return waiting;
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => jest.restoreAllMocks());

test('asks one service for at most two things at once, and gets to them all', async () => {
  const waiting = slowNetwork();
  const urls = [1, 2, 3, 4, 5].map((n) => `https://past.example/${n}`);
  const replies = Promise.all(urls.map(getJson));
  const asked: string[] = [];

  while (asked.length < urls.length) {
    await settle();
    expect(waiting.length).toBeGreaterThan(0);
    expect(waiting.length).toBeLessThanOrEqual(2);
    const { url, reply } = waiting.shift()!;
    asked.push(url);
    reply({ ok: true, json: async () => url });
  }
  expect(await replies).toEqual(urls);
});

test('a busy service does not hold up another', async () => {
  const waiting = slowNetwork();
  for (const n of [1, 2, 3]) void getJson(`https://past.example/${n}`);
  void getJson('https://forecast.example/');
  await settle();
  expect(waiting.map(({ url }) => new URL(url).host)).toContain('forecast.example');
  while (waiting.length) {
    waiting.shift()!.reply({ ok: true, json: async () => null });
    await settle();
  }
});

test('a refusal does not block the requests behind it', async () => {
  const waiting = slowNetwork();
  const results = Promise.allSettled([1, 2, 3].map((n) => getJson(`https://past.example/${n}`)));
  await settle();
  waiting.shift()!.reply({ ok: false, status: 429 });
  waiting.shift()!.reply({ ok: false, status: 429 });
  await settle();
  waiting.shift()!.reply({ ok: true, json: async () => 'third' });
  expect((await results).map(({ status }) => status)).toEqual(['rejected', 'rejected', 'fulfilled']);
});
