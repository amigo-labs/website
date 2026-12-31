// GET with retries for scripts/fetch-data.ts. GitHub's raw host answers 503
// for half a minute now and then; giving up early fails the refresh job, and a
// failed Cloudflare build leaves the site on its old data until the next push.

/** Waits between the attempts, in milliseconds: six attempts over about half a minute. */
const WAITS = [1000, 2000, 4000, 8000, 16000];

export interface HttpOptions {
  headers?: Record<string, string>;
  /** Replaced in the tests. */
  fetch?: typeof globalThis.fetch;
  sleep?: (ms: number) => Promise<unknown>;
}

/**
 * The response, or the last one after every retry. Retries server errors, 429
 * and failed connections; a refused token (401) is dropped once.
 */
export async function http(url: string, options: HttpOptions = {}): Promise<Response> {
  const get = options.fetch ?? globalThis.fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const headers: Record<string, string> = { 'user-agent': 'amigo-labs-website', ...options.headers };
  for (let attempt = 0; ; attempt++) {
    const wait = WAITS[attempt];
    try {
      let res = await get(url, { headers });
      if (res.status === 401 && headers.authorization) {
        console.warn('warn: GITHUB_TOKEN was refused, continuing without it');
        delete headers.authorization;
        res = await get(url, { headers });
      }
      if ((res.status < 500 && res.status !== 429) || wait === undefined) return res;
    } catch (e) {
      if (wait === undefined) throw e;
    }
    await sleep(wait);
  }
}
