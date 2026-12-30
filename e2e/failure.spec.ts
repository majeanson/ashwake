import { expect, test, type Locator, type Page } from '@playwright/test';
import { begin } from './helpers';

/**
 * THE TWO FAILURES A PLAYER CAN ACTUALLY BE SHOWN (`PASS.md` P8.3).
 *
 * Both are about a page that is up and cannot draw, and both were reached by
 * the other rows of this item before anything was written for them:
 *
 *   THE BOARD LOST ITS CONTEXT   `board/gl.ts` has asked for a lost context
 *                                back since 2026-09-02 and nothing ever ran
 *                                it. When the browser does not return one, the
 *                                board was a black rectangle for the life of
 *                                the page with a live HUD answering taps over
 *                                it, and not a word said.
 *   THE BUNDLE NEVER ARRIVED     `index.html`'s browser-floor guard tells the
 *                                visitor their browser is too old, because the
 *                                only thing it can see is that the module
 *                                never set its flag. P8.1 hit that with a
 *                                stale chunk and P8.5 with an offline visit,
 *                                and both were written down as notes rather
 *                                than fixed. This is the fix.
 *
 * **Both engines, because it was tried (P6.1, 2026-09-10).** This file was
 * written chromium-only on the guess that WebKit's context behaviour under
 * Playwright was uncharacterised. It is characterised now: both tests pass
 * there — `WEBGL_lose_context` is honoured, the wait runs out, and the panel
 * comes up with the same buttons. The guess would have kept the engine the
 * phone runs out of the one file about what a player is shown when the board
 * cannot draw.
 */

test.use({ viewport: { width: 390, height: 844 } });

test('a context that never comes back becomes a sentence', async ({ page }) => {
  await page.goto('/?seed=7&taught=1');
  await begin(page);
  await expect(page.locator('canvas')).toBeAttached();

  /*
   * A REAL loss, through the extension the browser provides for exactly this.
   * `getContext` on a canvas three is already drawing to hands back the SAME
   * context, so this is the board's own, not a probe's — and a context lost
   * this way is only ever restored by `restoreContext()`, which nothing calls.
   * That is the case the row asks for: lost, and never coming back.
   */
  const lost = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (canvas === null) return false;
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    const ext = gl?.getExtension('WEBGL_lose_context') ?? null;
    if (ext === null) return false;
    ext.loseContext();
    return true;
  });
  expect(lost, 'this browser would not give up its context').toBe(true);

  // `gl.ts` waits `RESTORE_MS` (4s) before believing it, so a blink never
  // raises this. The timeout is that wait plus room for a slow machine.
  await expect(page.locator('#boot-failure')).toBeVisible({ timeout: 12_000 });
  await expect(
    page.locator("#boot-failure [data-crash='reload']"),
    'the exit that works was not offered',
  ).toBeVisible();
  await expect(
    page.locator("#boot-failure [data-crash='continue']"),
    'CONTINUE was offered, into a canvas that cannot draw again on this page',
  ).toHaveCount(0);
});

/**
 * AND THE SENTENCE A PAGE SHOWS WHEN ITS BUNDLE NEVER ARRIVES.
 *
 * The guard is a CLASSIC script for a reason that has not changed — on an
 * engine that cannot parse the module bundle, it is the only thing that can
 * still speak. What it could not do is tell "this engine cannot parse it" from
 * "it never got here", because both look identical from inside: the flag is
 * unset. So a stale chunk, an offline visit and a genuinely old browser all
 * read the same sentence, and two of the three are wrong.
 *
 * The request is aborted rather than the file deleted, which is the shape of
 * every real version of this: a chunk the new build does not serve, a phone on
 * no bars, a proxy that ate it.
 */
test('a bundle that never arrived does not blame the browser', async ({ page }) => {
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto('/');

  const said = await page.locator('body').innerText();
  expect(said, 'an up-to-date browser was told it was too old').not.toContain(
    'navigateur plus récent',
  );
  expect(said, 'nothing was said at all about a page that cannot load').toContain(
    'n’a pas pu se charger',
  );
  // Both languages, like the guard's other sentence: the page is served in
  // French and read by people who do not read it.
  expect(said).toContain('could not load');
});

/**
 * AND THE PANEL CAN BE READ WHEN IT IS TALLER THAN THE PHONE (2026-12-30).
 *
 * It was centred with no scroll of its own, over a page that never scrolls. At
 * 320x568 in French a full report put the first line above the top of the
 * screen and COPIER LE RAPPORT below the bottom, with no way to either.
 *
 * Scrolled with the WHEEL and not `scrollIntoView`, which can move a box a
 * player cannot. Nothing here presses SEND: a test never sends a real report.
 */
const CHUNK = 'https://ashwake.marcportal.com/assets/Board-D3f9aQ2x.js';
const STACK = [
  "TypeError: Cannot read properties of undefined (reading 'neighbours')",
  ...['reconcileChildFibers', 'performUnitOfWork', 'workLoopSync', 'renderRootSync'].map(
    (name) => `at Object.${name} (${CHUNK}?v=${'20261230'.repeat(12)}:12:48213)`,
  ),
]
  .join('\n')
  .slice(0, 700);

async function wheelIntoView(page: Page, target: Locator, name: string): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.move(width / 2, height / 2);
  await expect(async () => {
    const box = await target.boundingBox();
    if (box === null) throw new Error(`${name} has no box`);
    const inside =
      box.y >= 0 && box.y + box.height <= height && box.x >= 0 && box.x + box.width <= width;
    if (!inside) await page.mouse.wheel(0, box.y + box.height / 2 - height / 2);
    expect(inside, `${name} is out of reach: y ${box.y}, height ${box.height}`).toBe(true);
  }).toPass({ timeout: 5000, intervals: [100] });
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 844, height: 390 },
]) {
  test.describe(`a long report at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, locale: 'fr-CA' });

    test('can be read and answered from end to end', async ({ page }) => {
      await page.goto('/?seed=7&taught=1');
      await begin(page);
      // An ordinary crash rather than a lost board: it is the class with all
      // four buttons, so it is the tallest panel there is.
      await page.evaluate(() => {
        setTimeout(() => {
          throw new Error('a crash made by the test');
        });
      });
      const panel = page.locator('#boot-failure');
      await expect(panel).toBeVisible();
      expect(STACK).toHaveLength(700);
      await page.locator('#boot-failure-detail').evaluate((el, text) => {
        el.textContent = text;
      }, STACK);

      const buttons = panel.locator('[data-crash]');
      await expect(buttons).toHaveCount(4);
      for (const button of await buttons.all())
        await wheelIntoView(page, button, await button.innerText());
      // Last, so the way back UP is walked too: the top is the end that a
      // centred scroller loses.
      await wheelIntoView(page, panel.locator('p').first(), 'the sentence');
    });
  });
}
