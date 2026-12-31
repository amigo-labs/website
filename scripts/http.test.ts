// node --test scripts/http.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { http } from './http.ts';

/** A fetch that plays back `answers` (a status, or an error to throw) and records the headers it saw. */
function fake(answers: (number | Error)[]) {
  const seen: Record<string, string>[] = [];
  const waits: number[] = [];
  const get = async (_url: unknown, init?: RequestInit) => {
    seen.push({ ...(init?.headers as Record<string, string>) });
    const next = answers[seen.length - 1]!;
    if (next instanceof Error) throw next;
    return new Response(null, { status: next });
  };
  return { seen, waits, options: { fetch: get as typeof fetch, sleep: async (ms: number) => waits.push(ms) } };
}

test('a 503 that lasts several seconds is waited out', async () => {
  const f = fake([503, 503, 503, 503, 200]);
  assert.equal((await http('https://x.test/', f.options)).status, 200);
  assert.deepEqual(f.waits, [1000, 2000, 4000, 8000]);
});

test('a dropped connection is retried', async () => {
  const f = fake([new TypeError('fetch failed'), 200]);
  assert.equal((await http('https://x.test/', f.options)).status, 200);
});

test('it gives up after six attempts', async () => {
  const down = fake([503, 503, 503, 503, 503, 503]);
  assert.equal((await http('https://x.test/', down.options)).status, 503);
  const lost = new TypeError('fetch failed');
  const f = fake([lost, lost, lost, lost, lost, lost]);
  await assert.rejects(http('https://x.test/', f.options), /fetch failed/);
});

test('a 404 is an answer, not a failure', async () => {
  const f = fake([404]);
  assert.equal((await http('https://x.test/', f.options)).status, 404);
  assert.deepEqual(f.waits, []);
});

test('a refused token is dropped and the request repeated without it', async () => {
  const f = fake([401, 200]);
  assert.equal((await http('https://x.test/', { ...f.options, headers: { authorization: 'Bearer x' } })).status, 200);
  assert.equal(f.seen[1]!.authorization, undefined);
});
