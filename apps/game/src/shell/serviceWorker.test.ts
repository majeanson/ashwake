import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

/**
 * THE SAVED SHELL IS THE BUILD ITS CACHE IS NAMED AFTER (2026-12-25).
 *
 * This runs the real `public/sw.js` against small fakes, because the case that
 * matters is a deploy landing under an old worker, and Playwright cannot stage
 * one: `context.route` does not see the worker's own fetches (the note at the
 * end of `e2e/offline.spec.ts`).
 *
 * The fakes keep the browser rules this file is about: a body is read once, a
 * failed `addAll` stores nothing, and `waitUntil` throws once an event is over.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, '..', '..', 'public', 'sw.js'), 'utf8');

const ORIGIN = 'https://ashwake.test';
const at = (url: string): string => new URL(url, ORIGIN).href;

const OLD = 'aaaaaaaaaaaa';
const NEW = 'bbbbbbbbbbbb';
const script = (sha: string): string => `/assets/index-${sha}.js`;
const page = (sha: string): string => `<script src="${script(sha)}"></script>`;

interface FakeRequest {
  url: string;
  method: string;
  mode: string;
}
interface MatchOptions {
  ignoreSearch?: boolean;
}
type Handler = (event: object) => void;

const urlOf = (request: FakeRequest | string): string =>
  at(typeof request === 'string' ? request : request.url);

/** Everything a site at one build answers; anything else is a 404. */
const siteAt = (sha: string): Map<string, string> =>
  new Map([
    ['/', page(sha)],
    ['/index.html', page(sha)],
    ['/version.json', JSON.stringify({ sha })],
    [script(sha), `the bundle of ${sha}`],
    ['/assets/daylight/terrain.png', 'art the precache does not carry'],
  ]);

function boot(source = SOURCE) {
  const net = { site: siteAt(OLD), online: true, fetched: [] as string[] };
  const disk = { full: false };
  /** While set, a page navigation waits here instead of being answered. */
  let held: Promise<void> | null = null;

  const fetch = async (request: FakeRequest | string): Promise<Response> => {
    const { pathname } = new URL(urlOf(request));
    net.fetched.push(pathname);
    if (held !== null && typeof request !== 'string' && request.mode === 'navigate') await held;
    if (!net.online) throw new TypeError('Failed to fetch');
    const body = net.site.get(pathname);
    const response = new Response(body ?? 'not found', { status: body === undefined ? 404 : 200 });
    // What a same-origin answer is in a browser; a constructed one is 'default'.
    return Object.defineProperty(response, 'type', { value: 'basic' });
  };

  const stores = new Map<string, Map<string, string>>();
  const open = (name: string) => {
    const held = stores.get(name) ?? new Map<string, string>();
    stores.set(name, held);
    const put = async (request: FakeRequest | string, response: Response): Promise<void> => {
      const body = await response.text();
      if (disk.full) throw new DOMException('full', 'QuotaExceededError');
      held.set(urlOf(request), body);
    };
    const addAll = async (urls: string[]): Promise<void> => {
      const answers = await Promise.all(urls.map((url) => fetch(url)));
      if (answers.some((r) => !r.ok)) throw new TypeError('Request failed');
      await Promise.all(answers.map((r, i) => put(urls[i] as string, r)));
    };
    return { put, addAll, add: (url: string) => addAll([url]) };
  };
  const caches = {
    open: (name: string) => Promise.resolve(open(name)),
    keys: () => Promise.resolve([...stores.keys()]),
    delete: (name: string) => Promise.resolve(stores.delete(name)),
    match: (request: FakeRequest | string, options: MatchOptions = {}) => {
      const key = (url: string): string => (options.ignoreSearch ? (url.split('?')[0] ?? '') : url);
      for (const store of stores.values()) {
        for (const [url, body] of store) {
          if (key(url) === key(urlOf(request))) return Promise.resolve(new Response(body));
        }
      }
      return Promise.resolve(undefined);
    },
  };

  let timers: (() => void)[] = [];
  const handlers = new Map<string, Handler>();
  runInNewContext(
    // Stamped the way `serviceWorkerStamp` in `vite.config.ts` does it.
    source
      .replace('__BUILD_SHA__', OLD)
      .replace("'__PRECACHE_ASSETS__'", JSON.stringify(JSON.stringify([script(OLD)]))),
    {
      URL,
      caches,
      fetch,
      setTimeout: (fire: () => void) => timers.push(fire),
      self: {
        location: new URL(ORIGIN),
        clients: { claim: () => Promise.resolve() },
        skipWaiting: () => Promise.resolve(),
        addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
      },
    },
  );

  /** One event, alive only while something it was given is still pending. */
  const dispatch = (type: string, request?: FakeRequest) => {
    const extended: Promise<unknown>[] = [];
    let dispatching = true;
    let pending = 0;
    const extend = (work: Promise<unknown>): void => {
      if (!dispatching && pending === 0) throw new DOMException('over', 'InvalidStateError');
      pending += 1;
      const done = (): void => void (pending -= 1);
      work.then(done, done);
      extended.push(work);
    };
    let response: Promise<Response> | undefined;
    handlers.get(type)?.({
      request,
      waitUntil: extend,
      respondWith: (answer: Promise<Response>) => {
        response = answer;
        extend(answer);
      },
    });
    dispatching = false;
    return {
      body: async (): Promise<string> => {
        if (response === undefined) throw new Error('the worker did not answer this request');
        return (await response).text();
      },
      /** Every promise the event was given, including any added on the way. */
      settled: async (): Promise<void> => {
        for (let i = 0; i < extended.length; i += 1) await extended[i];
      },
    };
  };

  return {
    net,
    disk,
    install: () => dispatch('install').settled(),
    navigate: (url: string) => dispatch('fetch', { url: at(url), method: 'GET', mode: 'navigate' }),
    get: (url: string) => dispatch('fetch', { url: at(url), method: 'GET', mode: 'cors' }),
    /** What the cache named after the old build holds for one path. */
    saved: (url: string) => stores.get(`ashwake-${OLD}`)?.get(at(url)),
    savedPaths: () => [...(stores.get(`ashwake-${OLD}`)?.keys() ?? [])],
    holdNavigations: (): (() => void) => {
      let release = (): void => undefined;
      held = new Promise((resolve) => (release = resolve));
      return release;
    },
    fireTimers: () => {
      const due = timers;
      timers = [];
      for (const fire of due) fire();
    },
  };
}

/** An installed old worker, one deploy later. */
async function afterADeploy(source?: string) {
  const worker = boot(source);
  await worker.install();
  worker.net.site = siteAt(NEW);
  return worker;
}

const expectOldShell = (worker: ReturnType<typeof boot>): void => {
  expect(worker.saved('/')).toBe(page(OLD));
  expect(worker.saved('/index.html')).toBe(page(OLD));
};

describe('a navigation', () => {
  it("answered by another build's page leaves the saved shell alone", async () => {
    const worker = await afterADeploy();
    const before = worker.savedPaths();
    for (const url of ['/', '/index.html', '/?seed=7']) {
      const visit = worker.navigate(url);
      // The fast network answer is what the page gets.
      expect(await visit.body()).toBe(page(NEW));
      await visit.settled();
    }
    expectOldShell(worker);
    expect(worker.savedPaths()).toEqual(before);
  });

  it('would fail that check if the answer were cloned in time and stored', async () => {
    const anchor = 'const network = fetch(request);';
    expect(SOURCE).toContain(anchor);
    const worker = await afterADeploy(
      SOURCE.replace(
        anchor,
        `${anchor}
        event.waitUntil(network.then((response) => {
          const copy = response.clone();
          return caches.open(VERSION).then((cache) => cache.put(request, copy));
        }));`,
      ),
    );
    await worker.navigate('/').settled();
    expect(worker.saved('/')).toBe(page(NEW));
    expect(() => expectOldShell(worker)).toThrow();
  });

  it('gets the original shell when the network then fails', async () => {
    const worker = await afterADeploy();
    await worker.navigate('/').settled();
    await worker.navigate('/?seed=7').settled();

    worker.net.online = false;
    for (const url of ['/', '/index.html', '/?seed=7']) {
      expect(await worker.navigate(url).body()).toBe(page(OLD));
    }
    // And the script that shell names is there to start it.
    expect(await worker.get(script(OLD)).body()).toBe(`the bundle of ${OLD}`);
  });

  it('is answered from the cache when the timer wins, and a late failure is quiet', async () => {
    const worker = boot();
    await worker.install();
    const release = worker.holdNavigations();
    const visit = worker.navigate('/?seed=7');
    // One turn, so `/version.json` has said the build still matches.
    await new Promise((resolve) => setTimeout(resolve, 0));
    worker.fireTimers();
    expect(await visit.body()).toBe(page(OLD));

    // Vitest fails the run on an unhandled rejection, which is the assertion.
    worker.net.online = false;
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expectOldShell(worker);
  });
});

describe('any other file', () => {
  const ART = '/assets/daylight/terrain.png';
  const BYTES = 'art the precache does not carry';

  it('is fetched once, stored, and served from the cache after that', async () => {
    const worker = boot();
    await worker.install();
    const first = worker.get(ART);
    expect(await first.body()).toBe(BYTES);
    await first.settled();
    expect(worker.saved(ART)).toBe(BYTES);

    worker.net.online = false;
    expect(await worker.get(ART).body()).toBe(BYTES);
    expect(worker.net.fetched.filter((path) => path === ART)).toHaveLength(1);
  });

  it('still arrives when the device is too full to store it', async () => {
    const worker = boot();
    await worker.install();
    worker.disk.full = true;
    const visit = worker.get(ART);
    expect(await visit.body()).toBe(BYTES);
    // Rejects if the failed write were not swallowed.
    await visit.settled();
    expect(worker.saved(ART)).toBeUndefined();
  });
});
