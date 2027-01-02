import { expect, test, type Page } from '@playwright/test';
import { NNBSP } from '../packages/core/src/text/format';
import { begin, clearCards, openMore, pastTheFilm, watchErrors } from './helpers';

/**
 * Everything that is not the run (Stage 4, 2026-08-29).
 *
 * The panels are unit-tested for their markup; what only a browser can prove is
 * that they are REACHABLE — that a player who taps MORE gets to their worlds,
 * their shop and their hall of fame, and gets back out of each one. Ashwake 1's
 * menus were each correct in isolation and still had a room you could enter
 * and not leave.
 *
 * And the rule that outranks all of it: **the board host never remounts**
 * (`CLAUDE.md`). Opening a panel, switching worlds and restoring a backup are
 * all state changes, so the canvas on screen at the start must be the same
 * element at the end — losing it loses the WebGL context, and iOS does not
 * always give one back.
 */

test.use({ viewport: { width: 390, height: 844 } });

const panel = (page: Page, id: string) => page.locator(`[data-panel="${id}"]`);

/** The identity of the live canvas, so a remount can be caught. R3F mounts it
 *  a tick after the shell, so the first read waits for it rather than reporting
 *  'none' and quietly passing against itself. */
async function canvasId(page: Page): Promise<string> {
  await page.locator('canvas').waitFor({ state: 'attached' });
  return page.evaluate(() => {
    const el = document.querySelector('canvas');
    if (el === null) return 'none';
    const marked = el as HTMLCanvasElement & { dataset: DOMStringMap };
    marked.dataset['seen'] ??= String(Math.random());
    return marked.dataset['seen'] ?? 'none';
  });
}

/**
 * Which panel is actually PAINTED on top — which is not always the one the
 * stack says is on top, and that gap is the bug this catches (2026-08-30).
 *
 * `waitFor({ state: 'visible' })` passes on a panel that is buried: every panel
 * is opaque and `position: fixed`, so a second one over it changes nothing that
 * Playwright's visibility check looks at. And `elementFromPoint` cannot see it
 * either — Chromium skips `inert` subtrees when hit-testing, so it cheerfully
 * reported the buried panel's neighbour. So this reads the stacking rule
 * itself: higher z-index wins, and a tie goes to whichever comes later in the
 * DOM.
 */
async function paintedOnTop(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    let best: { id: string | null; z: number } | null = null;
    document.querySelectorAll('[data-panel]').forEach((el) => {
      const z = Number(getComputedStyle(el).zIndex) || 0;
      // >= so that a later sibling wins the tie, which is what the painter does.
      if (best === null || z >= best.z) best = { id: el.getAttribute('data-panel'), z };
    });
    return best === null ? null : (best as { id: string | null }).id;
  });
}

test('every room off MORE opens and comes back', async ({ page }) => {
  const errors = watchErrors(page);
  // A device that has met every lesson: this is about the menus, not about
  // walking a card stack out of the way.
  await page.goto('/?taught=1');
  const before = await canvasId(page);

  await page.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });

  // A virgin device is offered the rooms that mean something on one: the
  // manual, its worlds, and settings. The shop and the hall of fame arrive with
  // a run to show in them.
  //
  // THIS DEVICE is NOT in this loop any more (2026-09-08). It joined it on
  // 2026-08-31 when it stopped being a section at the bottom of MORE and became
  // a room like the others; it is now a room off SETTINGS, because MENU's ten
  // rows were layered into three groups and the read-once things went one level
  // down (Marc: *"overall there is too much buttons, need to layerize things
  // properly"*). It is walked below instead, two doors deep, which is the same
  // check with one more door in it.
  for (const room of ['manual', 'worlds', 'settings']) {
    await page.locator(`[data-go="${room}"]`).click();
    await panel(page, room).waitFor({ state: 'visible' });
    /*
     * And it is the room the player can SEE.
     *
     * Panels are rendered from one fixed list in `App` and all shared a
     * z-index, so the painter's order was that list's order: MORE sits late in
     * it, and the manual and SETTINGS — the two rooms MORE's own menu opens —
     * arrived underneath it. The room was open, focused and taking every tap,
     * behind a MORE that was inert and fully opaque. Marc, 2026-08-30: *"the
     * more panel doesnt appear or is bugged when we navigate further"*. This
     * loop already walked all three and passed through the whole thing.
     */
    expect(await paintedOnTop(page), `${room} opened UNDER the panel that opened it`).toBe(room);
    await panel(page, room).locator('.panel-back').click();
    await panel(page, room).waitFor({ state: 'detached' });
    await panel(page, 'more').waitFor({ state: 'visible' });
  }

  /*
   * And THIS DEVICE, two doors deep — the room where a tap can destroy
   * something (2026-09-08).
   *
   * The same three claims as the loop above and one more that only a nested
   * room can break: BACK from here lands on SETTINGS rather than on the board.
   * A stack that forgets its middle is how a player ends up on the map with a
   * panel still believing it is open.
   */
  await page.locator('[data-go="settings"]').click();
  await panel(page, 'settings').waitFor({ state: 'visible' });
  await page.locator('[data-go="device"]').click();
  await panel(page, 'device').waitFor({ state: 'visible' });
  expect(await paintedOnTop(page), 'THIS DEVICE opened under the panel that opened it').toBe(
    'device',
  );
  await panel(page, 'device').locator('.panel-back').click();
  await panel(page, 'device').waitFor({ state: 'detached' });
  await panel(page, 'settings').waitFor({ state: 'visible' });
  await panel(page, 'settings').locator('.panel-back').click();
  await panel(page, 'settings').waitFor({ state: 'detached' });
  await panel(page, 'more').waitFor({ state: 'visible' });

  await panel(page, 'more').locator('.panel-back').click();
  await panel(page, 'more').waitFor({ state: 'detached' });
  expect(await canvasId(page)).toBe(before);
  expect(errors).toEqual([]);
});

test('a finished run banks, and the end screen spends it', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?end=1&taught=1');
  await begin(page);

  const end = page.locator('[data-hud="end"]');
  await end.waitFor({ state: 'visible' });

  /*
   * WHICH RUN THIS WAS, and where it stands (2026-09-02).
   *
   * `settle` has computed both since the rules were lifted and returned
   * neither, so this screen never once said RUN 1 or NEW BEST. A first finish
   * on a clean device is a new best by definition and has no PREVIOUS best to
   * be short of, which is the case Ashwake 1 named: "0 short of best" under a
   * score is a line lying twice.
   */
  await expect(end.locator('[data-hud="which-run"]')).toBeVisible();
  await expect(end.locator('[data-hud="new-best"]')).toBeVisible();
  expect(await end.locator('[data-hud="short-of-best"]').count()).toBe(0);
  // D23's line is dark until Session C has run (`ui.firstRun`, off): this is
  // RUN 1, the one ending it would speak on, and it must not.
  expect(await end.locator('[data-hud="first-run"]').count()).toBe(0);

  // RUN 1 is the short ending (2026-10-19): the score, the relics, the shop and
  // NEW RUN, and nothing folded. The breakdown arrives with the second.
  expect(await end.locator('[data-end="details"]').count()).toBe(0);
  expect(await end.locator('[data-buy]').count()).toBeGreaterThan(0);
  await page.goto('/?end=1&taught=1&runs=1');
  await begin(page);
  await end.waitFor({ state: 'visible' });

  // The breakdown is folded, and opening it is the whole of the answer to
  // "why was the number what it was".
  await end.locator('[data-end="details"] summary').first().click();
  expect(await end.locator('.bars').count()).toBeGreaterThan(0);
  expect(await end.locator('.arc-chart').count()).toBe(1);

  /*
   * AND THE LEDGER ADDS UP.
   *
   * The bars can only ever speak for tiles that were POPPED, so before the
   * two end-of-run bonuses were printed they summed to a fraction of the score
   * with nothing on screen accounting for the difference. Read the rows back
   * and check the arithmetic against the score itself: a breakdown that does
   * not add up reads as a bug in the game rather than an incomplete breakdown.
   */
  const rows = end.locator('.payout-row');
  expect(await rows.count()).toBeGreaterThanOrEqual(4);
  // French groups from five digits up. The separator alone comes out, so any
  // other stray character is still a NaN and still fails.
  const read = (text: string | undefined) => Number(text?.replaceAll(NNBSP, ''));
  const values = await rows.locator('dd').allInnerTexts();
  const total = read(values.at(-1));
  const parts = values.slice(0, -1).reduce((n, v) => n + read(v.replace('+', '')), 0);
  expect(parts, 'the payout rows must sum to the total they stand under').toBe(total);
  // The DIGITS, not the heading: `.end-score` is an `h1` since 2026-09-02 and
  // carries a visually-hidden sentence beside the number, because "heading
  // level 1, 4210" is a landmark that names nothing.
  expect(total).toBe(read(await end.locator('.end-score [aria-hidden="true"]').innerText()));

  // The shop is on the end screen because that is where the relics were
  // earned. At least one upgrade row, whether or not it is affordable.
  expect(await end.locator('[data-buy]').count()).toBeGreaterThan(0);

  // And the run reached the hall of fame — the settle step, proved from the
  // outside rather than from its own unit test.
  await end.locator('[data-door="more"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });
  expect(await panel(page, 'fame').locator('details').count()).toBeGreaterThan(0);

  /*
   * AND THE ROW SAYS THE RUN'S SHAPE (2026-09-13, Marc's ruling, `PASS.md`
   * P7.7).
   *
   * Every finished run has always stored nine facts and this row printed
   * four; the five added are how many tiles it took, how many were cashed,
   * the biggest single pop and where it landed, destinations claimed and
   * bounties collected. `CLAUDE.md`: before calling a screen done, grep for a
   * consumer of every action it can produce — and a label that exists in the
   * catalogue and is rendered by nothing is exactly the class of fault that
   * list was written for. So the row is OPENED here and the sentences are
   * read off it.
   *
   * Counted rather than read, and that is deliberate: this spec sets no
   * locale, so the sentences here are whichever catalogue the browser's
   * language picked. NINE CELLS is the claim itself and it is true in both
   * languages — comparing against `STRINGS_FR` would have been a test that
   * passes or fails on Playwright's default locale rather than on the screen.
   *
   * The composed cell is checked separately because it is the only one built
   * by a catalogue FUNCTION rather than looked up: the biggest pop carries its
   * moment beside it, and `·` is this repository's divider in both languages.
   */
  const row = panel(page, 'fame').locator('details').first();
  await row.locator('summary').click();
  await expect(row.locator('.fact-label')).toHaveCount(9);
  await expect(row.locator('.fact-value').filter({ hasText: '·' })).toHaveCount(1);

  expect(errors).toEqual([]);
});

/*
 * D23, THE FIRST FINISHED RUN (DECISIONS.md D13, 2026-09-29), with its flag
 * on — the only way to reach it until Session C has run. A flag a test cannot
 * turn on is a line nobody can prove is wired: the test above proves it is
 * dark on RUN 1, and this one that the same ending speaks once it is lit, and
 * that the line stands over the shop it points at.
 */
test('the first finished run says what it opened, behind its flag', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?end=1&taught=1&ff=ui.firstRun');
  await begin(page);

  const end = page.locator('[data-hud="end"]');
  await end.waitFor({ state: 'visible' });
  await expect(end.locator('[data-hud="which-run"]')).toBeVisible();
  const line = end.locator('[data-hud="first-run"]');
  await expect(line).toHaveCount(1);
  await expect(line).toBeVisible();
  const lineTop = await line.evaluate((el) => el.getBoundingClientRect().top);
  const shopTop = await end
    .locator('.shop-row')
    .first()
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(lineTop, 'the first-run line stands over the shop it names').toBeLessThan(shopTop);

  expect(errors).toEqual([]);
});

test('a menu is navigable two deep, and a scene change empties the stack', async ({ page }) => {
  /*
   * Marc, 2026-08-30: *"make sure all menus and overlapped menus on top are all
   * navigable and backable and make sense (especially for More)."* Two faults,
   * both only reachable deep in the stack, which is why neither had been seen.
   *
   * **A door onto a panel already in the stack did nothing.** `push` returned
   * early if the id was open, so a door onto a buried panel left the thing on
   * top standing and the button the player just pressed appeared dead. It
   * RAISES now: "open X" means "X is on top" (`ui/dialog.tsx`). Reachable
   * three deep before 2026-09-03, through the manual's own MENU tab (MORE →
   * the manual → its own way back into MORE, asked for a second time); that
   * tab is retired now — MORE is the one hub every other panel opens from and
   * none of them link back into it except by `.panel-back` — so the stack
   * this game can build no longer buries a panel under a control that could
   * ask for it again. `ui/dialog.tsx`'s `push` still raises rather than
   * no-ops, which is worth keeping; there is simply no UI path left to prove
   * it wrong if it regressed.
   *
   * **A scene change closed panels by NAME.** Four call sites ran
   * `worlds.hide(); more.hide()`, which is Ashwake 1's `resetShell()` — a
   * hand-maintained list that `ui/dialog.tsx`'s docblock says "had already
   * missed three". This one had missed four: stepping into another world from
   * two panels deep left the WORLDS panel's opener open over the new world's
   * board. Still fully provable, and still what this test is for.
   */
  const errors = watchErrors(page);
  const openIds = (): Promise<(string | null)[]> =>
    page
      .locator('[data-panel]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-panel')));

  await page.goto('/?taught=1&runs=5&place=12');
  await begin(page);
  await page.waitForTimeout(500);

  // Two deep: MORE, then the manual on top of it. BACK walks out one layer.
  await openMore(page);
  await panel(page, 'more').locator('[data-go="manual"]').click();
  await panel(page, 'manual').waitFor({ state: 'visible' });
  await expect
    .poll(() => paintedOnTop(page), { message: 'MENU did not raise the manual over the board' })
    .toBe('manual');

  await panel(page, 'manual').locator('.panel-back').click();
  expect(await openIds(), 'BACK from the manual did not reveal MORE under it').toEqual(['more']);

  // Two deep again, and step into another WORLD from the bottom of it.
  await panel(page, 'more').locator('[data-go="worlds"]').click();
  await panel(page, 'worlds').waitFor({ state: 'visible' });
  await page.locator('[data-slot="2"]').click();
  await expect
    .poll(openIds, { message: 'a scene change left a panel standing over the new board' })
    .toEqual([]);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the manual draws the game’s own pictures, and lines them all up', async ({ page }) => {
  /*
   * Marc, 2026-08-30: *"in how to play we reuse the same visuals as in game for
   * all"*, and *"make sure all indentation is good."*
   *
   * The manual drew a ground as a rounded SQUARE of the terrain's flat fill,
   * its figures as flat polygons, and its STASH figure as hand-rolled spans —
   * three second-hand copies of things the board and the hand already draw. A
   * legend whose alphabet is in a different hand from the board's is teaching a
   * second alphabet.
   *
   * The pin is IDENTITY, not resemblance: the file a row's swatch points at
   * must be the file the hand's own card points at. Anything weaker passes
   * while the two drift.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&seed=7&place=12');
  await begin(page);
  await page.waitForTimeout(800);

  // What the HAND draws, which is the board's own baked art.
  const inHand = await page
    .locator('.hand .tile-art image')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(inHand.length, 'the hand draws no baked tile').toBeGreaterThan(0);

  await openMore(page);
  await panel(page, 'more').locator('[data-go="manual"]').click();
  await panel(page, 'manual').waitFor({ state: 'visible' });
  await page.locator('[data-tab="start"]').click();
  await page.waitForTimeout(800);

  // What the START tab's rows draw: the two grounds the hand never holds (STONE
  // is a row of POP and a WALL a row of THE EXPEDITION, and the board draws
  // both; the Legend that listed them is gone, 2026-10-13). The four the hand
  // does hold live on the GROUNDS tab, as the rows' own marks.
  const inLegend = await page
    .locator('[data-panel="manual"] .tip-lit image')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(inLegend.length, 'the START rows draw no baked ground').toBeGreaterThan(0);
  await page.locator('[data-tab="grounds"]').click();
  await page.waitForTimeout(800);
  const inGrounds = await page
    .locator('[data-panel="manual"] .tip-mark img')
    .evaluateAll((els) => els.map((el) => el.getAttribute('src')));
  for (const src of inHand) {
    expect(
      [...inLegend, ...inGrounds],
      `the manual does not draw ${src}, which the hand does`,
    ).toContain(src);
  }
  expect(
    inLegend.some((h) => h?.includes('terrain.stone')),
    'no baked stone',
  ).toBe(true);
  expect(
    inLegend.some((h) => h?.includes('terrain.wall')),
    'no baked wall',
  ).toBe(true);

  // And a FIGURE fills its hexes with the same art rather than a flat colour.
  await page.locator('[data-tab="start"]').click();
  await page.waitForTimeout(800);
  const inFigure = await page
    .locator('figure svg image')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(inFigure.length, 'a figure draws no baked ground').toBeGreaterThan(0);
  for (const src of inFigure) {
    expect(src, 'a figure drew something that is not a terrain slot').toMatch(/terrain\./);
  }

  /*
   * INDENTATION. Every section on a tab starts at one left edge: the heading's
   * text, its prose, its figure and its caption. Half the lessons carry a mark
   * and half do not, so before this the marked ones were indented past their
   * own paragraphs and the markless ones sat at the margin.
   */
  const edges = await page.locator('[data-panel="manual"] section').evaluateAll((sections) =>
    sections.flatMap((section) => {
      const bits = section.querySelectorAll<HTMLElement>('h2 > span:last-child, p, figcaption');
      return [...bits].map((el) => Math.round(el.getBoundingClientRect().left));
    }),
  );
  expect(edges.length, 'the tab has no sections').toBeGreaterThan(3);
  expect(
    new Set(edges).size,
    `the manual is ragged: left edges ${[...new Set(edges)].join(', ')}`,
  ).toBe(1);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('every mark on every screen is drawn, not typed', async ({ page }) => {
  /*
   * `DECISIONS.md` D10 (2026-08-30). Marc: *"no emojis only phosphor icons or
   * assets."*
   *
   * The unit tests hold the CATALOGUES and the registries. What only a browser
   * can say is that no surface types a mark straight into its markup — which is
   * exactly how `♦` came to stand in for luck on two different screens, and how
   * a `▾` lived in a CSS `content` where no test could see it at all.
   *
   * So this reads the rendered text of every screen the game has and fails on
   * any character from the retired vocabulary. Text rather than markup, because
   * a character in an `aria-label` is a character a screen reader reads out.
   */
  const errors = watchErrors(page);
  // The retired vocabulary, plus the two lookalikes it was drawn with.
  const RETIRED = [...'▲◆■●✚★◈❖✦⬢◉✤▦▨❋✓◇←✕▾♪♦'];

  const clean = async (where: string, drawn = true): Promise<void> => {
    const text = await page.evaluate(() => {
      const bits: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        const label = el.getAttribute('aria-label');
        if (label !== null) bits.push(label);
      }
      return `${document.body.innerText}${bits.join(' ')}`;
    });
    for (const mark of RETIRED) {
      expect(text.includes(mark), `${where} types the mark ${mark}`).toBe(false);
    }
    // And where the screen HAS a vocabulary, it is drawing it. The front door
    // deliberately has none — it is a lockup, a tagline and one button.
    if (drawn) {
      expect(await page.locator('svg.icon').count(), `${where} draws no icon`).toBeGreaterThan(0);
    }
  };

  await page.goto('/?taught=1&runs=30&place=24');
  await clean('the front door', false);
  await begin(page);
  await page.waitForTimeout(500);
  await clean('the board');

  await page.locator('[data-action="purse"]').click();
  await clean('the purse');
  await page.locator('[data-action="purse"]').click();

  await page.locator('[data-go="quick"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await clean('MORE, off the board');
  await panel(page, 'more').locator('[data-go="manual"]').click();
  await panel(page, 'manual').waitFor({ state: 'visible' });
  for (const tab of ['start', 'grounds', 'world', 'hand']) {
    await page.locator(`[data-tab="${tab}"]`).click();
    await clean(`the manual's ${tab} tab`);
  }
  // Back down to MORE, which is what the board's MENU opened onto: the front
  // door's own MORE is a different screen and this one is standing on a board.
  await panel(page, 'manual').locator('.panel-back').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  for (const room of ['worlds', 'shop', 'fame', 'settings']) {
    // Scoped to MORE: the manual's MENU tab underneath offers SETTINGS too,
    // which is the whole point of them being one wire and is two matches here.
    await panel(page, 'more').locator(`[data-go="${room}"]`).click();
    await panel(page, room).waitFor({ state: 'visible' });
    await clean(room);
    await panel(page, room).locator('.panel-back').click();
  }

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the board’s MENU opens MORE directly, and SOUND on it is one wire', async ({ page }) => {
  /*
   * Marc, 2026-08-30, twice in one session. First: *"make sure sound on or off
   * and how to play stays in the menu, add a menu button instead."* The corner
   * lost its music note and its `?` and gained one door — and the honest cost
   * was mute going three taps deep, which Ashwake 1 never allowed: it has
   * carried a board-level toggle since 2026-08-20, on his own launch call, *"a
   * way to toggle on/off easily"*. Then, on that cost: *"menu could add a
   * submenu for quick actions like sound in off etc and then an option that
   * goes to menu."*
   *
   * That submenu — a short list of its own, separate from MORE — was retired
   * 2026-09-03: it overlapped almost entirely with MORE's own row set, so the
   * board's MENU button opens MORE directly now (`Menu.tsx`'s doc comment).
   * Four things still have to be true and each is a way it goes wrong:
   *
   *   - MORE is REACHABLE from the board, which the version of this that
   *     shipped inside the board host was not — the host goes `inert` the
   *     moment anything is on the stack, so every row drew and none of them
   *     could be tapped;
   *   - SOUND switches IN PLACE and MORE stays open, because a panel that
   *     closes on a toggle is a panel you have to reopen to see whether the
   *     toggle took;
   *   - it is the SAME FLAG as the SETTINGS switch, because a muted game that
   *     says it is unmuted is worse than either state — the finding this test
   *     was originally written for;
   *   - and Escape closes it, because it is a door and the phone’s BACK button
   *     is the same gesture. A floating box in local state would walk BACK
   *     straight off the site.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&seed=7&place=12');
  await begin(page);

  // ONE button, in the TOP corner, and the two it replaced are gone.
  //
  // By `data-go`, which is the rule `helpers.ts` states for this exact button:
  // *"a selector that names a POSITION is a selector that breaks every time the
  // layout is an opinion, and this one has been an opinion four times."* It was
  // `.board-menu .menu` — and `.menu` was a class with no CSS rule at all, kept
  // alive only by this line, which is the thing being fixed (2026-09-02).
  await expect(
    page.locator('.board-menu [data-go="quick"]'),
    'the board has no MENU button',
  ).toBeVisible();
  expect(await page.locator('.camera .help').count(), '? is still on the board').toBe(0);
  expect(
    await page.locator('[data-action="sound"]').count(),
    'the sound button is still on the board',
  ).toBe(0);
  // And MENU has not drifted back down into the corner it left — the cluster
  // may legitimately hold VIEW, LUCK and SHARPNESS now (2026-09-04), which is
  // a different claim than the one this test makes: that the DOOR out of the
  // game stays out of it, checked by `data-go` rather than a raw count.
  expect(
    await page.locator('.camera [data-go]').count(),
    'a menu door drifted back into the camera corner',
  ).toBe(0);

  /*
   * The button is in the top half, and MORE opens near it.
   *
   * Marc, 2026-08-30: *"menu move top right"* — the door out of the game left
   * the corner a thumb sweeps fifty times a run. The thing that would silently
   * regress is the PANEL: it used to hang off the bottom of the screen while
   * its button was up here, which is a menu a screen away from what opened it,
   * and only a geometry check catches that. Everything else about it still
   * passes.
   */
  const topHalf = (sel: string): Promise<number> =>
    page.locator(sel).evaluate((el) => el.getBoundingClientRect().top / window.innerHeight);
  expect(await topHalf('.board-menu'), 'MENU is not in the top half of the screen').toBeLessThan(
    0.5,
  );

  await page.locator('[data-go="quick"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  const sound = panel(page, 'more').locator('[data-go="sound"]');
  await expect(sound, 'MENU opened no panel').toBeVisible();
  expect(
    await topHalf('[data-panel="more"]'),
    'MORE opened at the bottom, a screen away from the button that opened it',
  ).toBeLessThan(0.5);

  // Off by default: Marc chose a silent 1.0, and a phone game that surprises a
  // quiet room is uninstalled.
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect(sound, 'the sound row did not switch').toHaveAttribute('aria-pressed', 'true');
  await expect(
    sound,
    'the panel closed on a toggle, so nothing showed whether it took',
  ).toBeVisible();

  // SETTINGS agrees, because it is reading the same flag.
  expect(await paintedOnTop(page)).toBe('more');
  await panel(page, 'more').locator('[data-go="settings"]').click();
  await panel(page, 'settings').waitFor({ state: 'visible' });
  await expect(
    panel(page, 'settings').locator('[data-feature="ui.sound"]'),
    'the board and SETTINGS disagree about the sound',
  ).toHaveAttribute('aria-pressed', 'true');

  // And flipping it there flips the row, on the way back out. Two Escapes:
  // SETTINGS, then MORE.
  await panel(page, 'settings').locator('[data-feature="ui.sound"]').click();
  await page.keyboard.press('Escape');
  await expect(sound, 'MORE did not survive the room it opened').toBeVisible();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');

  // Escape closes MORE itself, like any other door.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-panel="more"]')).toHaveCount(0);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the phone’s BACK button closes the top panel, one at a time', async ({ page }) => {
  /*
   * The last gesture `INTERACTIONS.md` listed as missing (2026-08-30). On
   * Android, BACK with the manual open **left the site**: a player reading the
   * rules pressed the one button that means "go back" and lost the game.
   *
   * `DECISIONS.md` D9 rules out a router, and this is not one — the entries
   * carry no URL change, so a shared `?seed=` survives them. They are history
   * the way a native app uses it: one entry per open panel, and BACK pops one.
   *
   * The three things worth pinning are the three ways it goes wrong: it must
   * close ONE panel rather than all of them, it must not reload (the R3F host
   * cannot be remounted), and a panel closed from the UI must GIVE ITS ENTRY
   * BACK, or leaving the page takes one press per panel ever opened.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&seed=7');
  const before = await canvasId(page);

  // Two deep: MORE, then WORLDS on top of it.
  await page.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="worlds"]').click();
  await panel(page, 'worlds').waitFor({ state: 'visible' });

  // One press, one panel: the top goes and the one under it stays.
  await page.goBack();
  await panel(page, 'worlds').waitFor({ state: 'detached' });
  await expect(panel(page, 'more')).toBeVisible();

  // The second press empties the stack, and the game is still the game.
  await page.goBack();
  await panel(page, 'more').waitFor({ state: 'detached' });
  await expect(page.locator('[data-door="begin"]')).toBeVisible();
  expect(await canvasId(page), 'BACK reloaded the page').toBe(before);
  expect(
    await page.evaluate(() => (history.state as { ashwakePanels?: number } | null)?.ashwakePanels),
    'the stack kept an entry it no longer owns',
  ).toBeUndefined();

  /*
   * And a panel closed from the UI gives its entry back, so BACK is not owed
   * a press for a panel nobody has open any more. Measured through
   * `history.state`: after opening and closing, the top of the stack must be
   * an entry with no panel count on it.
   */
  await page.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await panel(page, 'more').locator('.panel-back').click();
  await panel(page, 'more').waitFor({ state: 'detached' });
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(() => (history.state as { ashwakePanels?: number } | null)?.ashwakePanels),
    'closing a panel from the UI left its history entry behind',
  ).toBeUndefined();

  expect(errors, errors.join('\n')).toEqual([]);
});

test('MAIN MENU walks back out of a finished run, without a reload', async ({ page }) => {
  /*
   * The end screen's third door, and the only one that leaves the run
   * entirely. It had no coverage: NEW RUN, SHARE and MORE were all walked and
   * this one was not, on the screen where a player is most likely to press it.
   *
   * The canvas id is the witness, as it is for the world switcher: "one page,
   * many sessions" (`CLAUDE.md`) means a scene change is a state change and
   * the R3F host never remounts. Losing it loses the WebGL context.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&end=1&runs=1');
  const before = await canvasId(page);
  await begin(page);
  await page.locator('[data-hud="end"]').waitFor({ state: 'visible' });

  await page.locator('[data-door="main"]').click();

  // Back at the front door, offering a beginning rather than a resume: MAIN
  // MENU ends the run it was standing on.
  await page.locator('[data-door="begin"]').waitFor({ state: 'visible' });
  await expect(page.locator('[data-hud="end"]')).toHaveCount(0);
  expect(await canvasId(page), 'MAIN MENU remounted the board host').toBe(before);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('switching worlds is a state change, never a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?taught=1');
  const before = await canvasId(page);

  await page.locator('[data-door="menu"]').click();
  await page.locator('[data-go="worlds"]').click();
  await panel(page, 'worlds').waitFor({ state: 'visible' });

  await page.locator('[data-slot="2"]').click();
  await panel(page, 'worlds').waitFor({ state: 'detached' });

  // The board is live in world 2, and it is the SAME board host.
  await page.locator('[data-stat="tiles"]').waitFor({ state: 'visible' });
  expect(await canvasId(page)).toBe(before);
  expect(errors).toEqual([]);
});

test("today's board is one tap from the front door", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?taught=1');

  // The badge is the catalogue's sentence about today, not a bare word.
  const door = page.locator('[data-door="daily"]');
  await door.waitFor({ state: 'visible' });
  expect((await door.textContent())?.trim().length).toBeGreaterThan(3);

  await door.click();
  // Straight into a live board — the daily is a run, not a screen about one.
  await page.locator('[data-stat="tiles"]').waitFor({ state: 'visible' });

  // And leaving it puts the player back in the world they came from rather
  // than asking them to pick one.
  await page.locator('[data-hud="hand"]').waitFor({ state: 'visible' });
  expect(errors).toEqual([]);
});

test('the appearance picker shows each direction, and switching one repaints', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?taught=1');

  await page.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="settings"]').click();
  await panel(page, 'settings').waitFor({ state: 'visible' });

  // Every direction is SHOWN, not just named: a swatch each, drawn from that
  // theme's own tokens. AUTO is the one row without one — it has no look of
  // its own.
  const picks = page.locator('[data-theme-pick]');
  expect(await picks.count()).toBeGreaterThan(2);
  expect(await page.locator('[data-theme-pick] .swatch').count()).toBe((await picks.count()) - 1);

  // Two directions do not paint the same board.
  const groundOf = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.locator('[data-theme-pick="daylight"]').click();
  // Polled rather than read once: applying a direction is a React render and
  // then a paint, and a single read can land between the two.
  await expect.poll(groundOf).toBe('rgb(232, 220, 196)');
  const light = await groundOf();
  await page.locator('[data-theme-pick="settlement"]').click();
  await expect.poll(groundOf).not.toBe(light);

  // And the choice is remembered, which is what makes it a setting.
  await expect(page.locator('[data-theme-pick="settlement"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(errors).toEqual([]);
});

test('a run can be handed to somebody', async ({ page, browserName }) => {
  /*
   * CHROMIUM ONLY, and it is the HARNESS that is the limit rather than the
   * game (2026-09-08). `grantPermissions(['clipboard-write'])` throws
   * "Unknown permission" on WebKit — Playwright implements that permission for
   * Chromium alone — so this test cannot reach its own subject there. The
   * clipboard path itself is engine-neutral code in `shell/share.ts`, and
   * every OTHER menus test runs on both.
   */
  test.skip(browserName !== 'chromium', 'clipboard permissions are a Chromium-only fixture');
  const errors = watchErrors(page);
  // No share sheet in headless Chromium, so this walks the clipboard path —
  // which is the desktop path anyway, and the one that can silently do
  // nothing.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?end=1&taught=1&seed=7');
  await begin(page);

  const share = page.locator('[data-action="share"]');
  await share.waitFor({ state: 'visible' });
  await share.click();

  // Waited for, not read straight after the click (2026-09-02): sharing now
  // DRAWS a card first — fonts, the board's snapshot, a PNG encode — so the
  // clipboard write lands a beat after the tap. The button's own COPIED is the
  // honest signal that it has, and reading before it appears was a race that
  // came back with an empty clipboard.
  await expect(share).toHaveText(/COPIED|COPIÉ/);

  const said = await page.evaluate(() => navigator.clipboard.readText());
  // The sentence, and a link that carries the SEED rather than this session's
  // own query — a shared link must not drag `?end=1&taught=1` along.
  expect(said).toMatch(/Ashwake/);
  expect(said).toContain('seed=7');
  expect(said).not.toContain('taught');
  expect(said).not.toContain('end=1');
  expect(errors).toEqual([]);
});

test('?themes=1 puts every direction one tap from the board', async ({ page }) => {
  // The workbench. SETTINGS could always switch directions; the panel doing
  // the switching COVERS the board being judged, which made comparing five of
  // them five round trips through a menu. Here the board never leaves.
  const errors = watchErrors(page);
  await page.goto('/?themes=1&taught=1&place=12');
  // Through the door first: the strip lives over the BOARD, because a board is
  // what a direction is judged on. The front door has its own SETTINGS route
  // for the chrome half.
  await begin(page);

  const strip = page.locator('[data-hud="directions"]');
  await strip.waitFor({ state: 'visible' });

  // Every direction that ships, plus AUTO — and the board still showing.
  // Two directions since D12 (2026-09-03): settlement and daylight.
  expect(await strip.locator('[data-theme-pick]').count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('[data-theme-pick="settlement"]')).toBeVisible();

  const groundOf = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.locator('[data-theme-pick="daylight"]').click();
  await expect.poll(groundOf).toBe('rgb(232, 220, 196)');
  await page.locator('[data-theme-pick="settlement"]').click();
  await expect.poll(groundOf).toBe('rgb(20, 16, 12)');

  // Remembered, because the way this gets used is to leave the phone on one
  // direction and come back to it.
  await page.reload();
  await expect
    .poll(async () => page.locator('[data-theme-pick="settlement"]').getAttribute('aria-pressed'))
    .toBe('true');

  expect(errors).toEqual([]);
});

test('the manual is complete for everyone, a virgin device included', async ({ page }) => {
  /*
   * 2026-10-15, Marc: _"how to play should be complete all the time"_. This
   * test was "the manual grows with the world" (2026-09-02, Ashwake 1's rule):
   * a section about a concept this device had not met stayed out, and a dot
   * marked the tab that held some back. It reversed: the first-contact cards
   * are what is kept short, and the book is where everything lives, so a
   * stranger and a veteran read the same book.
   */
  const errors = watchErrors(page);
  const read = async (url: string) => {
    await page.goto(url);
    await page.locator('[data-door="menu"]').click();
    await panel(page, 'more').waitFor({ state: 'visible' });
    await page.locator('[data-go="manual"]').click();
    await panel(page, 'manual').waitFor({ state: 'visible' });
    // Say which tab is being read before reading it (2026-09-02): the click
    // alone is flaky against a row that re-lays-out underneath it.
    const hand = panel(page, 'manual').locator('.tab[data-tab="hand"]');
    await expect
      .poll(async () => {
        if ((await hand.getAttribute('aria-selected')) !== 'true') await hand.click();
        return hand.getAttribute('aria-selected');
      })
      .toBe('true');
    return panel(page, 'manual').locator('.panel-title').count();
  };

  const virgin = await read('/');
  const veteran = await read('/?taught=1');
  expect(virgin, 'a virgin device reads the whole book').toBe(veteran);
  expect(virgin).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test('the manual shows the alphabet the rules are written in', async ({ page }) => {
  // Marc, 2026-08-29: "adding visuals and assets and symbols in the how to
  // play". The manual explained the rules and never showed the marks — a
  // player who met a glyph on a hex could only learn it by tapping that hex,
  // which needed them to have walked there first.
  const errors = watchErrors(page);
  await page.goto('/?taught=1');
  await page.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="manual"]').click();
  await panel(page, 'manual').waitFor({ state: 'visible' });

  // The marks that are not places — stone, a wall, the ripe and legal edges —
  // are rows beside the rules that use them (2026-10-13; the Legend is gone):
  // POP's and THE EXPEDITION's, on the first tab. The grounds are one tab over,
  // the destinations are THE MAP's rows below, and the rare ring is MAGIC's.
  await page.locator('[data-tab="start"]').click();
  await expect(page.locator('.legend'), 'the Legend came back').toHaveCount(0);
  for (const row of ['stone', 'ripeEdge', 'wall', 'legal'])
    await expect(
      panel(page, 'manual').locator(`[data-row="${row}"] .tip-lit .tip-lit-hex`),
      row,
    ).toHaveCount(1);
  await page.locator('[data-tab="world"]').click();

  /*
   * The rows are not buttons, but the WORDS in the book are (2026-10-13, Marc's
   * linking decision, reversing 2026-08-29's "nothing in the manual is
   * tappable"): a tap scrolls the book to the section the word names, and the
   * word that names the section you are in stays plain text. The tap itself is walked in the teaching
   * spec; this holds the other half: a destination row is still a row.
   */
  // The destinations are THE MAP's rows now, each leading with the board's own
  // lit hex and carrying its rule beside it.
  const shrine = panel(page, 'manual').locator('[data-row="shrine"]');
  await expect(shrine).toBeVisible();
  await expect(shrine.locator('.tip-lit')).toHaveCount(1);
  expect(
    await shrine.evaluate((el) => el.tagName.toLowerCase()),
    'a destination row is still a button',
  ).not.toBe('button');

  /*
   * The row IS the explanation (2026-08-30).
   *
   * Marc: "in how to play, we have the destinations enumerated, then later on
   * explanations, make sure all is one." The tab used to name the five places
   * here and then print a section for four of them below, so the same five
   * things were covered twice and neither pass was complete. The rule now
   * rides the row it belongs to, and the sections are gone: this asserts BOTH
   * halves, because either one alone is the old bug in the other direction.
   */
  await expect(shrine).toContainText(/permanent|pour de bon/i);
  expect(
    await panel(page, 'manual')
      .locator('h2')
      .filter({ hasText: /SHRINE|SANCTUAIRE/ })
      .count(),
    'a destination is explained twice on one tab again',
  ).toBe(0);

  // And a destination says what it DOES beside its name, with the map's rule
  // for each kind: a site's bounty and a territory's native ground under them.
  await expect(shrine.locator('.tip-name')).toHaveCount(1);
  await expect(panel(page, 'manual').locator('[data-row="site"] .ground-advice')).toHaveCount(1);
  await expect(panel(page, 'manual').locator('[data-row="territory"] .ground-advice')).toHaveCount(
    1,
  );
  await expect(panel(page, 'manual').locator('[data-row="lens"] .ground-advice')).toHaveCount(2);

  expect(errors).toEqual([]);
});

test('the hall of fame shows what this world has become', async ({ page }) => {
  // A world outlives every run played on it, and the only thing the game said
  // about one was a single line in the list. `knownFraction` and `unlockedBy`
  // were both written, tested, and called by nobody.
  const errors = watchErrors(page);
  await page.goto('/?end=1&taught=1&seed=7');
  await begin(page);
  // Bank a run, so the world has a history to show.
  await page.locator('[data-hud="end"]').waitFor({ state: 'visible' });

  // In the hall of fame since 2026-09-24 (Marc: "put it in hall of fame
  // somehow"), as its own tab, after WORLDS hid it below the picker.
  await page.locator('[data-door="more"]').click();
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });
  await page.locator('[data-tab="atlas"]').click();

  const atlas = page.locator('.atlas');
  await atlas.waitFor({ state: 'visible' });
  // Seven facts: runs, best, farthest, known, territories, shrines, finds.
  expect(await atlas.locator('.fact-label').count()).toBe(7);
  // KNOWN is a percentage — the least misleading story about an infinite
  // plane, and the number that proves this is the world's own memory rather
  // than the run's.
  await expect(atlas).toContainText('%');

  expect(errors).toEqual([]);
});

/**
 * A world's three numbers, named, on the smallest phone in the longer language
 * (2026-12-23). Three screens print the sentence and the widest one carries
 * the "you are here" mark beside it, so each row is measured: no line opens on
 * a separator or parts a word from its number, nothing leaves its row, and
 * nothing runs under the mark.
 */
test.describe('the three worlds, in French at 375x667', () => {
  test.use({ viewport: { width: 375, height: 667 }, locale: 'fr-CA' });

  /** The faults in each row matching `selector`, plus its printed lines. */
  const rowsOf = (page: Page, selector: string) =>
    page.locator(selector).evaluateAll((rows) =>
      rows.map((row) => {
        const box = row.getBoundingClientRect();
        const mark = row.querySelector('.world-here');
        const lines = new Map<number, string>();
        const faults: string[] = [];
        const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        const markBox = mark?.getBoundingClientRect();
        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          const inMark = mark?.contains(node) === true;
          const text = node.textContent ?? '';
          for (let i = 0; i < text.length; i++) {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const at = range.getBoundingClientRect();
            if (at.width === 0) continue;
            if (at.left < box.left || at.right > box.right + 0.5) faults.push(`out: ${text[i]}`);
            if (at.top < box.top - 0.5 || at.bottom > box.bottom + 0.5)
              faults.push(`over: ${text[i]}`);
            if (inMark) continue;
            if (markBox !== undefined && at.right > markBox.left) faults.push(`mark: ${text[i]}`);
            // The name and the tally differ in face, so lines are bucketed.
            const line = Math.round(at.top / 8);
            lines.set(line, (lines.get(line) ?? '') + text[i]);
          }
        }
        const printed = [...lines.values()].map((line) => line.trim());
        for (const line of printed)
          if (/^(·|parties)|(record|portée)$/.test(line)) faults.push(`split: ${line}`);
        return { text: row.textContent ?? '', printed, faults };
      }),
    );

  test('are named and fit, on every screen that lists them', async ({ page }) => {
    const errors = watchErrors(page);
    const tally = /300\sparties\s·\srecord\s\d\d\s\d{3}\s·\sportée\s\d\d/;
    const check = async (where: string, selector: string) => {
      const rows = await rowsOf(page, selector);
      expect(rows, where).toHaveLength(3);
      expect(rows[0]!.text, where).toMatch(tally);
      for (const row of rows)
        expect(row.faults, `${where}: ${row.printed.join(' / ')}`).toEqual([]);
    };

    await page.goto('/?runs=300&taught=1&place=12');
    await begin(page);
    await openMore(page);
    await page.locator('[data-go="worlds"]').click();
    await expect(panel(page, 'worlds').locator('.world-here')).toHaveCount(1);
    await check('WORLDS', '[data-panel="worlds"] [data-slot]');

    await page.goto('/?runs=300&taught=1&place=12');
    await begin(page);
    await openMore(page);
    await page.locator('[data-go="fame"]').click();
    await page.locator('[data-tab="totals"]').click();
    await check('TOTALS', '[data-panel="fame"] section:first-of-type .survey li');

    await page.goto('/?daily=2026-08-26&taught=1&end=1');
    await begin(page);
    await pastTheFilm(page);
    await page.locator('[data-action="import-daily"]').click();
    await check('KEEP', '[data-hud="end"] [data-slot]');

    expect(errors).toEqual([]);
  });
});

/**
 * The door still opens on a small phone (2026-08-29).
 *
 * The front door grew a three-sentence story on the day the settlement became
 * the direction, and on a 375×667 phone that pushed it past the viewport: a
 * flex column centred with `justify-content: center` clips its own top and
 * cannot be scrolled back to it, so the mark sat at -24px with `scrollTop`
 * already at 0 and MORE hung below the fold with no way down. Auto margins on
 * the ends centre it while it fits and let it start at its own padding when it
 * does not.
 *
 * The smallest phone anybody still hands you, because that is where a screen
 * that only just fits stops fitting. It runs at its own viewport rather than
 * the suite's 390×844 and says why.
 */
test('the front door fits the smallest phone, and scrolls when it does not', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/?seed=7');
  await page.locator('[data-door="begin"]').waitFor({ state: 'visible' });

  const box = await page.evaluate(() => {
    const door = document.querySelector('.front-door');
    const first = door?.firstElementChild;
    if (!(door instanceof HTMLElement) || !(first instanceof HTMLElement)) return null;
    return {
      scrollTop: door.scrollTop,
      top: first.getBoundingClientRect().top,
      overflows: door.scrollHeight > door.clientHeight,
      scrollable: getComputedStyle(door).overflowY,
    };
  });

  // Nothing above the top edge while the door is scrolled to the top: that is
  // the whole failure, and it is invisible to a test that only asks whether a
  // control exists.
  expect(box?.scrollTop).toBe(0);
  expect(box?.top ?? -1).toBeGreaterThanOrEqual(0);
  // And when it does overflow, there has to be a way down.
  if (box?.overflows === true) expect(box.scrollable).toBe('auto');

  // The one way off the door is still reachable.
  await page.locator('[data-door="menu"]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-door="menu"]')).toBeVisible();

  expect(errors).toEqual([]);
});

test('the ending hands the screen back to the board it ended on', async ({ page }) => {
  /*
   * Marc, 2026-08-30: *"the ground you walked ‘picture’ is ugly, i dont want a
   * picture i want to actual screengame where we can move around."*
   *
   * It was a 240px PNG snapshot blown up to 26rem. The board it pictures never
   * went anywhere: the R3F canvas lives once above every scene and never
   * remounts, so at the moment a run ends the real board is still mounted,
   * still holding the cells it ended on, and still able to pan, pinch and FIT.
   * It was simply covered by an opaque page.
   *
   * Three things have to be true, and the third is the one a screenshot would
   * not catch: the ending steps aside, the board becomes REACHABLE again
   * (`inert` off, which is the same condition the keyboard reads), and the
   * canvas is the same element throughout — because a scene change that
   * remounts the host loses the WebGL context, which is the rule that outranks
   * everything else on this screen.
   */
  const errors = watchErrors(page);
  await page.goto('/?end=1&taught=1');
  await begin(page);
  const before = await canvasId(page);

  const end = page.locator('[data-hud="end"]');
  await end.waitFor({ state: 'visible' });
  // Covered means unreachable: a finished run left the board non-inert under
  // an opaque page, so a Tab walked the keyboard onto a board nobody could see.
  await expect(
    page.locator('.board-host'),
    'the board was reachable under the end screen',
  ).toHaveAttribute('inert', '');

  // No snapshot of the board on the ending — its picture is a door onto the
  // real one (2026-09-25).
  await page.locator('[data-action="walk-map"]').click();

  await expect(end, 'the ending did not step aside').toHaveCount(0);
  await expect(
    page.locator('.board-host'),
    'the board is still inert with the ending stood aside',
  ).not.toHaveAttribute('inert', '');
  // And the view button came with it: FIT is most of the reason to be here,
  // and the bar at the bottom sits exactly where the cluster is pinned.
  const view = page.locator('[data-action="camera"]');
  await expect(view, 'no view button while walking the ending').toBeVisible();
  await view.click();

  // Back to the numbers, and the score is still the score.
  await page.locator('[data-action="end-back"]').click();
  await end.waitFor({ state: 'visible' });
  await expect(page.locator('[data-action="end-back"]')).toHaveCount(0);

  // The whole of it was a state change: same canvas, start to finish.
  expect(await canvasId(page), 'walking the ending remounted the board').toBe(before);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a scrolled panel keeps its head, top and bottom', async ({ page }) => {
  /*
   * Marc, with a photo of HOW TO PLAY scrolled halfway down (2026-09-01):
   * *"make sure we use all bottom space and that when scrolling the top space
   * is not overflowed."* In the photo a paragraph and a whole section heading
   * are drawn ABOVE the header, in the strip the notch reserves — the header
   * reads as having stopped covering.
   *
   * The cause was one property in the wrong place: `.panel` was the scroll
   * container AND carried `padding-top: env(safe-area-inset-top)`. A scroll
   * container clips at its PADDING box, so content scrolled up into that inset
   * is still painted, while a sticky child sticks from the CONTENT box — and
   * the gap between those two edges is exactly a notch tall, and exactly what
   * the photo shows. The bottom inset had the mirror problem: a dead band under
   * the scrollport that no line could ever be scrolled into.
   *
   * So the head is a fixed flex item now and `.panel-body` is the scrollport.
   * Both halves are geometry, which is why this is a browser test and not a
   * unit one: the assertion is that the scrollport begins where the head ends
   * and runs to the bottom of the screen, WHILE SCROLLED — the state the whole
   * fault only appears in.
   *
   * Chromium reports every safe-area inset as 0, so this cannot see the notch
   * itself. It can see the shape that made the notch dangerous, and that is the
   * part a phone cannot be asked about on every push.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&seed=7&place=12');
  await begin(page);
  await openMore(page);
  await panel(page, 'more').locator('[data-go="manual"]').click();
  const manual = panel(page, 'manual');
  await manual.waitFor({ state: 'visible' });
  // The longest tab, so there is certainly something to scroll.
  await page.locator('[data-tab="world"]').click();
  await page.waitForTimeout(300);

  const body = manual.locator('.panel-body');
  const scrolled = await body.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });
  expect(scrolled, 'the panel body did not scroll at all').toBeGreaterThan(0);

  // The PANEL itself never scrolls: two scrollports answering one flick is how
  // the head came loose from the top of the screen in the first place.
  expect(
    await manual.evaluate((el) => el.scrollTop),
    'the panel scrolled as well as its body',
  ).toBe(0);

  const head = await manual.locator('.panel-top').boundingBox();
  const view = await body.boundingBox();
  const size = page.viewportSize();
  if (head === null || view === null || size === null) throw new Error('no layout');

  // Nothing can be painted above the head, because nothing scrolls above it.
  expect(Math.round(view.y), 'the scrollport begins above the head that covers it').toBe(
    Math.round(head.y + head.height),
  );
  // And it runs to the bottom of the screen: every pixel below the head is
  // page, rather than a band reserved and never used.
  expect(
    Math.round(view.y + view.height),
    'the scrollport stops short of the bottom of the screen',
  ).toBe(size.height);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a panel takes the keyboard with it, and the hand behind it is unreachable', async ({
  page,
}) => {
  /*
   * B1.8, pinned (2026-09-03).
   *
   * `.board-host` has gone `inert` under an open dialog since the stack was
   * built and the HAND never did — so a Tab out of the manual walked onto POP,
   * SACRIFICE and four cards sitting under an opaque page: controls that are
   * invisible, that spend a run's resources, and that a keyboard player reaches
   * before they reach the panel's own BACK.
   *
   * The fix wraps the purse and the bar in a `display: contents` element that
   * takes the attribute and gives the layout nothing, on the reasoning that
   * `inert` is inherited down the FLAT tree and does not care about boxes. That
   * reasoning is the part worth a test: it is a claim about what a browser
   * does, and `e2e/targets.spec.ts` — which skips `[inert]` subtrees — checks
   * the DOM rather than the behaviour, so it would agree with itself either
   * way.
   *
   * So this asks the only question that matters: press Tab until it comes back
   * around, and see where focus is ALLOWED to land.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&seed=7&place=12');
  await begin(page);

  // The hand is really there and really reachable first, or the assertion
  // below would pass on a board that simply has no cards. LUCK is not this
  // check any more (2026-09-04): the button moved to the camera cluster,
  // over the board rather than in the hand — see `screens/Camera`.
  await expect(page.locator('.controls .tile').first()).toBeVisible();

  // From the BOARD, which is the only place the hand exists to be reached
  // behind: MENU, then HOW TO PLAY.
  await page.locator('[data-go="quick"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="manual"]').click();
  await panel(page, 'manual').waitFor({ state: 'visible' });

  const landed = new Set<string>();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    landed.add(
      await page.evaluate(() => {
        const el = document.activeElement;
        if (!(el instanceof HTMLElement)) return 'none';
        if (el.closest('[data-panel]') !== null) return 'panel';
        if (el.closest('.controls') !== null) return 'THE HAND';
        if (el.closest('.board-host') !== null) return 'THE BOARD';
        return el === document.body ? 'body' : 'elsewhere';
      }),
    );
  }

  expect(
    [...landed],
    'Tab reached something behind the open panel — the hand or the board',
  ).not.toContain('THE HAND');
  expect([...landed]).not.toContain('THE BOARD');
  // And it did reach the panel, so the walk was real rather than stuck.
  expect([...landed], 'Tab never reached the panel at all').toContain('panel');

  expect(errors, errors.join('\n')).toEqual([]);
});

/**
 * WHICH GAME, and the sentence a change to the game made false (2026-09-09).
 *
 * The manual's first section tells a player which of the three kinds of run
 * they are in and what does not apply to it. It said *"Nothing below about
 * KEEPING or buying applies here"* on a daily and on a shared board — and as of
 * 2026-09-09 keeping DOES apply: the ending offers to continue the board as one
 * of the three worlds. Buying is still the honest half.
 *
 * This is the surface nothing else can check. The catalogue's own tests prove
 * the sentences exist and are typeset for their language; `view.test.ts` proves
 * the facts under them. Whether the RIGHT one reaches the screen for the run
 * being played is a question only a browser can answer, and copy that has gone
 * stale is the failure mode with no stack trace.
 */
test('the manual tells a shared run what applies to it, and keeping now does', async ({ page }) => {
  const errors = watchErrors(page);
  // A seed that is not this device's world: a shared board.
  await page.goto('/?seed=515151&taught=1&place=6');
  await begin(page);

  await openMore(page);
  await page.locator('[data-panel="more"] [data-go="manual"]').click();
  const which = page.locator('[data-panel="manual"] section', { hasText: 'WHICH GAME' }).first();
  await expect(which).toBeVisible();

  // It knows which game this is.
  await expect(which).toContainText('A SHARED RUN');
  // And it no longer says keeping does not apply here, because it does.
  await expect(
    which,
    'the manual still tells a shared run that keeping does not apply',
  ).toContainText('Nothing below about buying applies here');
  await expect(which).not.toContainText('keeping or buying');
  // The offer itself, named where a player reads about the mode.
  await expect(which, 'the manual never mentions keeping the board').toContainText(
    'keep the board as one of your worlds',
  );

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a row in the hall of fame plays its run back, and the diary comes back after', async ({
  page,
}) => {
  /*
   * WATCHING FROM THE DIARY (2026-09-23, Marc, asked how far back a replay
   * should reach: *"every run in the hall of fame"*).
   *
   * The end screen's own button is tested in `board.spec.ts`; this is the
   * other door, and the one with a place to return to. A player three taps
   * into their diary who watches a run must be put back in their diary — not
   * handed the end screen, which is what a film with one way home would do.
   *
   * `?end=1` with no `?seed=`: a seeded board banks a `shared` row, and a
   * shared row is a run on somebody else's board. This is the device's own.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&end=1');
  await begin(page);

  // Past the film the run earns for itself, straight to the numbers.
  const bar = page.locator('[data-hud="watching"]');
  if (await bar.isVisible()) await page.locator('[data-action="watch-skip"]').click();

  await page.locator('[data-door="more"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });

  const row = panel(page, 'fame').locator('details').first();
  await row.locator('summary').click();
  const watch = row.locator('[data-action="watch-row"]');
  await expect(watch, 'a kept run offered no way to watch it').toBeVisible();
  await watch.click();

  // The panel steps out of the way and the board plays.
  await expect(panel(page, 'fame'), 'the diary stayed over the film').toBeHidden();
  await expect(bar, 'the row opened onto nothing').toBeVisible();

  // And when it is over, the diary is where the player is put back.
  await page.locator('[data-action="watch-skip"]').click();
  await expect(bar).toBeHidden();
  await expect(panel(page, 'fame'), 'the watcher was not put back in the diary').toBeVisible();

  expect(errors).toEqual([]);
});

test('a film opened in the middle of a run is the board alone', async ({ page }) => {
  /*
   * Marc, 2026-09-25: "make sure we go into a replay view where we see tiles,
   * map, but no message or anythgng can pop". MENU is on the board during a
   * run, so the hall — and its REPLAY — is reachable mid-run, and a film
   * played there under the run's whole chrome: the stats, the hand, the
   * cluster, the toast. Only the film's own bar may be on screen, and the run
   * is all back when it closes.
   */
  const errors = watchErrors(page);
  // One banked run to watch, then a new run being played.
  await page.goto('/?taught=1&end=1');
  await begin(page);
  const bar = page.locator('[data-hud="watching"]');
  if (await bar.isVisible()) await page.locator('[data-action="watch-skip"]').click();
  await page.locator('[data-action="new-run"]').first().click();
  const stats = page.locator('[data-hud="stats"]');
  await expect(stats, 'NEW RUN did not start a run').toBeVisible();

  await openMore(page);
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });
  const row = panel(page, 'fame').locator('details').first();
  await row.locator('summary').click();
  await row.locator('[data-action="watch-row"]').click();

  await expect(bar, 'the row opened onto nothing').toBeVisible();
  for (const [what, sel] of [
    ['the stats', '[data-hud="stats"]'],
    ['the hand', '[data-hud="hand"]'],
    ['the camera cluster', '.camera'],
    ['the toast', '.toast'],
    ['a card', '.card'],
  ] as const) {
    await expect(page.locator(sel), `${what} showed over the film`).toHaveCount(0);
  }
  await expect(page.locator('.notices')).toBeHidden();

  await page.locator('[data-action="watch-skip"]').click();
  await expect(bar).toBeHidden();
  // Back in the diary, and under it, the run as it was.
  await expect(panel(page, 'fame')).toBeVisible();
  await expect(stats, 'the run did not come back after the film').toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a hall-of-fame film opened from the front door plays on the board', async ({ page }) => {
  /*
   * Marc, 2026-09-25: *"replays from hall of fame dont work, they get me to
   * the main menu, then get me back to the hall of fame after a while"*.
   *
   * The test above reaches the diary from the END screen, where `started` is
   * already true — and there it worked. From the FRONT DOOR the film played
   * under the door: an opaque, full-screen scene painted over the film's bar
   * and SKIP, over an inert board. `toBeVisible()` passes for an element
   * another one covers, so the checks here are the ones a finger makes: the
   * door is gone, the board takes taps, and what is under SKIP's centre is
   * SKIP.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&end=1');
  await begin(page);
  const bar = page.locator('[data-hud="watching"]');
  if (await bar.isVisible()) await page.locator('[data-action="watch-skip"]').click();

  // Back to the front door, then into the diary from there.
  await page.locator('[data-door="main"]').click();
  const door = page.locator('.front-door');
  await expect(door).toBeVisible();
  await door.locator('[data-door="menu"]').click();
  await panel(page, 'more').waitFor({ state: 'visible' });
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });

  const row = panel(page, 'fame').locator('details').first();
  await row.locator('summary').click();
  await row.locator('[data-action="watch-row"]').click();

  await expect(bar, 'the row opened onto nothing').toBeVisible();
  await expect(door, 'the front door stayed over the film').toHaveCount(0);
  await expect(page.locator('.board-host'), 'the board takes no taps').not.toHaveAttribute(
    'inert',
    /.*/,
  );
  const skip = page.locator('[data-action="watch-skip"]');
  const b = await skip.boundingBox();
  if (b === null) throw new Error('SKIP has no box');
  const reached = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest('[data-action="watch-skip"]') != null,
    [b.x + b.width / 2, b.y + b.height / 2] as const,
  );
  expect(reached, 'something is drawn over SKIP').toBe(true);

  // And SKIP puts the player back in the diary, over the front door.
  await skip.click();
  await expect(bar).toBeHidden();
  await expect(panel(page, 'fame'), 'the watcher was not put back in the diary').toBeVisible();
  await expect(door, 'the front door did not come back under the diary').toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a run that earned marks carries them in the diary, like Ashwake 1', async ({ page }) => {
  /*
   * Marc, 2026-09-24: "show them like ashwake 1". Every run stores what made
   * it worth remembering and, until today, no screen showed it. A first run on
   * a device's own world earns at least a best, so its row carries the mark
   * and the count, and opening it lists them in words. No `?seed=`: a shared
   * board's row has no marks at all.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&end=1');
  await begin(page);
  await page.locator('[data-hud="end"]').waitFor({ state: 'visible' });

  await page.locator('[data-door="more"]').click();
  await page.locator('[data-go="fame"]').click();
  await panel(page, 'fame').waitFor({ state: 'visible' });

  const marked = page.locator('.fame-marked').first();
  await expect(marked, 'the row did not carry its marks').toBeVisible();
  await expect(marked).toHaveAttribute('aria-label', /\d/);

  await page.locator('.fold summary').filter({ has: marked }).click();
  const lines = page.locator('.fame-marks li');
  expect(await lines.count(), 'the opened row did not list its marks').toBeGreaterThan(0);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the diary marks what a run did before its last move', async ({ page }) => {
  /*
   * The wiring, which `settle.test.ts` cannot prove: it hands `settle` a
   * baseline itself. `?end=1` cannot see it either, because that run is over
   * before the shell has merged anything. So the board opens a placement short
   * of its end, and by the last move the live world already holds the reach
   * this run is to be marked for.
   */
  const errors = watchErrors(page);
  await page.goto('/?taught=1&place=115');
  await begin(page);
  const ending = page.locator('[data-hud="end"]');
  await expect(ending, 'the script already ended the run, so this proves nothing').toHaveCount(0);

  // The world has to HOLD the reach first, which is the whole case.
  const reachHeld = (): Promise<number> =>
    page.evaluate(() => {
      const raw = localStorage.getItem('ashwake.world.1.v1') ?? '{}';
      return (JSON.parse(raw) as { farthestReach?: number }).farthestReach ?? 0;
    });
  await expect.poll(reachHeld, { message: 'the world never learnt the run' }).toBeGreaterThan(0);
  const held = await reachHeld();

  // On keys, because the marker moves in hexes: a tap lands wherever the easing
  // camera has put the board, and a last move that goes farther out earns the
  // mark by itself.
  for (let i = 0; i < 40 && (await ending.count()) === 0; i++) {
    await clearCards(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
  }
  await expect(ending, 'the run never ended').toBeVisible();

  const row = await page.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem('ashwake.timeline.v1') ?? '[]') as {
      reach: number;
      highlights?: { kind: string }[];
    }[];
    return { reach: rows[0]?.reach, kinds: rows[0]?.highlights?.map((h) => h.kind) };
  });
  expect(row.reach, 'the last move went farther, so this proves nothing').toBe(held);
  expect(row.kinds, 'the reach was lost to the live world').toEqual(
    expect.arrayContaining(['best-score', 'best-reach']),
  );

  expect(errors, errors.join('\n')).toEqual([]);
});
