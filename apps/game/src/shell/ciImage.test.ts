import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * THE BROWSER JOBS RUN IN PLAYWRIGHT'S OWN IMAGE (2026-09-30), and its tag is
 * a version.
 *
 * `.github/workflows/ci.yml` stopped installing browsers: two runs in a row
 * spent sixteen minutes of a twenty-five minute ceiling pulling Ubuntu
 * packages from a slow apt mirror. The image ships the browsers instead — for
 * ONE Playwright version, so the tag has to be the one the lockfile installs.
 *
 * Until 2026-12-16 the tag was written out in both jobs and this test compared
 * it with the lockfile, so every Dependabot bump went red until somebody moved
 * it by hand. The `versions` job reads it from the lockfile now. What is left
 * to hold is that nobody writes a version out again, that both jobs take that
 * job's answer, and that the lockfile still has the one line it looks for.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

const ci = read('.github/workflows/ci.yml');

/** One job's own lines, from its key to the next line indented as little. */
const job = (name: string): string =>
  new RegExp(`^ {2}${name}:\\n((?: {4}.*\\n|\\n)+)`, 'm').exec(ci)?.[1] ?? '';

describe('the browser image', () => {
  it('has no version written out in ci.yml', () => {
    const images = [...ci.matchAll(/^\s*image:\s*(.+)$/gm)].map((m) => m[1]);
    expect(images.length, 'no image in ci.yml').toBeGreaterThan(0);
    for (const image of images) expect(image).not.toMatch(/\d+\.\d+/);
  });

  it.each(['smoke', 'e2e'])('is tagged by the versions job in %s', (name) => {
    expect(job(name)).toMatch(/^ {4}needs: versions$/m);
    expect(job(name)).toContain(
      '\n      image: mcr.microsoft.com/playwright:v${{ needs.versions.outputs.playwright }}-noble\n',
    );
  });

  // GitHub reads a missing output as an empty string, not as an error.
  it('gets its tag from an output the versions job declares', () => {
    expect(job('versions')).toContain(
      '\n      playwright: ${{ steps.lockfile.outputs.playwright }}\n',
    );
  });

  it('has exactly one Playwright version in the lockfile to read', () => {
    // The shape the job greps for: the key, with `resolution:` on the next line.
    const locked = [
      ...read('pnpm-lock.yaml').matchAll(/^ {2}'@playwright\/test@(.*)':\n {4}resolution:/gm),
    ].map((m) => m[1]);
    expect(locked).toEqual([expect.stringMatching(/^\d+\.\d+\.\d+$/)]);
  });
});
