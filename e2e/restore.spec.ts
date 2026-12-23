import { expect, test, type Page } from '@playwright/test';
import { begin, clearCards, openMore, placeOneTile, watchErrors } from './helpers';

/**
 * RESTORE, through the screen a player uses (2026-12-23).
 *
 * The codec and the disk were tested and the device was not: the backup landed
 * in storage, and the app went on holding the purse, the lessons and the open
 * world from before it, and wrote them back over the restored ones at the next
 * change. So this looks at both, the shop on screen and the disk after a
 * reload, and once for each of the three places a restore can be pressed from.
 */

test.use({ viewport: { width: 390, height: 844 } });

/** The seed of the world the backup left open, in slot 2. */
const RESTORED_SEED = 4242;

const world = (worldSeed: number): string =>
  JSON.stringify({
    worldSeed,
    revealed: [],
    territories: [],
    shrines: [],
    finds: [],
    goalsMet: [],
    perks: [],
    worn: null,
    runs: 1,
    bestPoints: 12,
    farthestReach: 3,
  });

const purse = (relics: number): string =>
  JSON.stringify({ relics, bought: {}, met: ['walked', 'toured'] });

const BACKUP = JSON.stringify({
  format: 1,
  sha: 'e2e',
  at: '2026-12-23T00:00:00.000Z',
  keys: {
    'ashwake.progress.v1': purse(412),
    'ashwake.slot.v1': '2',
    'ashwake.world.2.v1': world(RESTORED_SEED),
  },
});

/** A device with a world of its own and a small purse. Once: an init script
 *  runs again on a reload, and would undo the very thing being checked. */
async function seedDevice(page: Page): Promise<void> {
  await page.addInitScript(
    (keys) => {
      if (sessionStorage.getItem('seeded') !== null) return;
      sessionStorage.setItem('seeded', '1');
      for (const [key, value] of Object.entries(keys)) localStorage.setItem(key, value);
    },
    {
      'ashwake.progress.v1': purse(5),
      'ashwake.slot.v1': '1',
      'ashwake.world.1.v1': world(77),
    },
  );
}

async function expectRestored(page: Page): Promise<void> {
  await clearCards(page);
  await openMore(page);
  await page.locator('[data-go="shop"]').click();
  // The purse is the panel's first line.
  await expect(page.locator('[data-panel="shop"] .note').first()).toContainText('412');
  await page.locator('[data-panel="shop"] [data-close-all]').click();

  const kept = await page.evaluate(() => {
    const field = (key: string, name: string): unknown => {
      const raw = localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as Record<string, unknown>)[name];
    };
    return {
      relics: field('ashwake.progress.v1', 'relics'),
      slot: localStorage.getItem('ashwake.slot.v1'),
      open: field('ashwake.world.2.v1', 'worldSeed'),
      // The world the backup did not carry: a write still owed by the run that
      // was on the board would put it back.
      old: localStorage.getItem('ashwake.world.1.v1'),
      oldRun: localStorage.getItem('ashwake.run.1.v1'),
    };
  });
  expect(kept).toEqual({ relics: 412, slot: '2', open: RESTORED_SEED, old: null, oldRun: null });
}

for (const [from, path] of [
  ['a world', '/'],
  ['a daily', '/?daily=2026-09-02'],
  ['a shared board', '/?seed=31337'],
] as const) {
  test(`a backup restored from ${from} is what the app goes on using`, async ({ page }) => {
    const errors = watchErrors(page);
    await seedDevice(page);
    await page.goto(path);
    await begin(page);

    await openMore(page);
    await page.locator('[data-go="settings"]').click();
    await page.locator('[data-go="device"]').click();
    const room = page.locator('[data-panel="device"]');
    await room.locator('textarea').fill(BACKUP);
    // The two taps: the label, then the consequence it turns into.
    const restore = room.locator('.panel-menu button').nth(1);
    await restore.click();
    await expect(restore).toHaveClass(/armed/);
    await restore.click();
    await expect(room, 'the restore did not enter a world').toHaveCount(0);

    // An ordinary turn, and longer than the keeper waits before it writes.
    await placeOneTile(page);
    await page.waitForTimeout(600);
    await expectRestored(page);

    // And from the disk alone: `/`, because the link in the address bar would
    // open its own board again.
    if (path === '/') await page.reload();
    else await page.goto('/');
    await begin(page);
    await expectRestored(page);

    expect(errors).toEqual([]);
  });
}
