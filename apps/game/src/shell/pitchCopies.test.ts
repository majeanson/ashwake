import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STRINGS_EN, STRINGS_FR } from '@text/index';

/**
 * THE PITCH IS COPIED BY HAND INTO FOUR PLACES READ BEFORE ANY JS RUNS
 * (2026-12-12; the hidden text inside #root, 2026-12-22).
 *
 * `ui.pitch` lives in the catalogue (D4), but the install manifest, the
 * `<noscript>` block, the #root block and the head's description meta tags are
 * read by a browser or a crawler that never runs the bundle, so `text/` cannot
 * feed them — the stated pre-JS exception. Nothing checked the copies, so a
 * change to `pitch` would have left them stale and nobody would have seen it.
 * This is that check: move the catalogue, and this goes red until the copies
 * move with it.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

const FR = STRINGS_FR.ui.pitch;
const EN = STRINGS_EN.ui.pitch;
const html = read('apps/game/index.html');
const collapse = (s: string): string => s.replace(/\s+/g, ' ').trim();
// The head carries the pitch's first sentence only: an unfurl shows one line.
const firstSentence = (s: string): string => s.slice(0, s.indexOf('.') + 1);
const metaContent = (attr: string): string | undefined =>
  new RegExp(`<meta\\s+${attr}\\s+content="([^"]*)"`).exec(html)?.[1];

describe('the pre-JS copies of the pitch', () => {
  it('the manifest description is the fr-CA ui.pitch', () => {
    const manifest = JSON.parse(read('apps/game/public/manifest.webmanifest')) as {
      description?: string;
    };
    expect(
      manifest.description,
      'manifest.webmanifest `description` drifted from fr-CA `ui.pitch`',
    ).toBe(FR);
  });

  it('the <noscript> block holds both ui.pitch sentences', () => {
    // Anchored on the `<p>` inside: the page's comments mention `<noscript>`
    // too, and the first draft of this test matched one of them instead.
    const noscript = /<noscript>\s*(<p[\s\S]*?)<\/noscript>/.exec(html)?.[1];
    expect(noscript, 'index.html has no <noscript> block').toBeDefined();
    const text = collapse((noscript ?? '').replace(/<[^>]*>/g, ' '));
    expect(text, 'index.html <noscript> drifted from fr-CA `ui.pitch`').toContain(FR);
    expect(text, 'index.html <noscript> drifted from en `ui.pitch`').toContain(EN);
  });

  it('the #root block holds both ui.pitch sentences as ordinary text', () => {
    // Comments cut first: they describe the markup and could be matched instead.
    const markup = html.replace(/<!--[\s\S]*?-->/g, '');
    const root = /<div id="root">([\s\S]*?)<\/div>/.exec(markup)?.[1];
    expect(root, 'index.html has no #root block').toBeDefined();
    const text = collapse((root ?? '').replace(/<[^>]*>/g, ' '));
    expect(text, 'index.html #root block drifted from fr-CA `ui.pitch`').toContain(FR);
    expect(text, 'index.html #root block drifted from en `ui.pitch`').toContain(EN);
  });

  it('the description and og:description are each pitch’s first sentence, fr-CA · en', () => {
    const expected = `${firstSentence(FR)} · ${firstSentence(EN)}`;
    expect(
      metaContent('name="description"'),
      'index.html <meta name="description"> drifted from the first sentence of fr-CA and en `ui.pitch`',
    ).toBe(expected);
    expect(
      metaContent('property="og:description"'),
      'index.html <meta property="og:description"> drifted from the first sentence of fr-CA and en `ui.pitch`',
    ).toBe(expected);
  });
});
