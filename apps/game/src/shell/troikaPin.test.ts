import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * ONE COPY OF TROIKA (2026-12-23), and the pin is drei's to move.
 *
 * `drei`'s `<Text>` draws the board's numbers with `troika-three-text`, and
 * `board/Labels.tsx` calls `preloadFont` on the same module to warm its font.
 * Two versions in the lockfile would probably be two copies in the renderer
 * chunk, with the font warmed in the one that draws nothing. CI measured the
 * renderer on Dependabot's PR #23 at 319.9 KB gzipped against a 296.9 KB bar.
 *
 * No real version is written here, so a drei upgrade that moves both passes.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

const ONE_COPY =
  'drei and the app must share one copy of troika-three-text; the pin in ' +
  'apps/game/package.json moves with @react-three/drei, never alone';

const pinned = (
  JSON.parse(read('apps/game/package.json')) as { dependencies: Record<string, string> }
).dependencies['troika-three-text'];

const lock = read('pnpm-lock.yaml');

/** The lockfile's `packages:` entry: the key, with `resolution:` on the next line. */
const ENTRY = /^ {2}troika-three-text@(.*):\n {4}resolution:.*\n/gm;

const expectOneCopy = (lockfile: string): void => {
  const locked = [...lockfile.matchAll(ENTRY)].map((m) => m[1]);
  expect(locked, ONE_COPY).toEqual([pinned]);
};

/** The same entry, as if the lockfile had resolved another version. */
const another = (entry: string): string => entry.replace(/@.*:\n/, '@999.0.0:\n');

describe('troika-three-text', () => {
  it('is in the lockfile once, at the version the app pins', () => {
    expectOneCopy(lock);
  });

  it('fails, and says why, on a lockfile holding two versions', () => {
    const two = lock.replace(ENTRY, (entry) => `${entry}\n${another(entry)}`);
    expect([...two.matchAll(ENTRY)]).toHaveLength(2);
    expect(() => expectOneCopy(two)).toThrow(ONE_COPY);
  });

  it('fails on one version that is not the pinned one', () => {
    expect(() => expectOneCopy(lock.replace(ENTRY, another))).toThrow(ONE_COPY);
  });
});
