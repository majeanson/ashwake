import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@content/locale';
import {
  EMPTY_PROGRESS,
  equip,
  PERKS,
  perkText,
  priceOf,
  UPGRADES,
  upgradeText,
  type Progress,
} from '@meta/progress';
import { NNBSP, stringsFor } from '@text/index';
import { resolveTheme } from '@theme/index';
import { DialogStack } from '../ui/dialog';
import { Shop } from './Shop';

/**
 * WHAT EACH BUTTON IN THE SHOP IS CALLED (2026-12-26).
 *
 * A screen reader lists controls without their rows, so two perks were two
 * buttons called PORTER and a finished ladder was one called AU MAX.
 */

const theme = resolveTheme(null);
const [worn, spare] = [PERKS[0]!, PERKS[1]!];
const top = UPGRADES[0]!;

const progress: Progress = {
  ...EMPTY_PROGRESS,
  relics: 9999,
  found: [worn.id, spare.id],
  equipped: [worn.id],
  bought: { [top.id]: top.levels },
};

/** The visible balance beside a hidden sentence that was already grouped
 *  (2026-12-28), in both places the shop is drawn. */
describe.each(LOCALES)('the shop’s balance in %s', (locale) => {
  const balance = (relics: number, onBack?: () => void) => {
    const { container } = render(
      <DialogStack>
        <Shop
          progress={{ ...progress, relics }}
          theme={theme}
          s={stringsFor(locale)}
          onProgress={() => {}}
          onTerm={() => {}}
          onBack={onBack}
        />
      </DialogStack>,
    );
    return container.querySelector(
      `${onBack === undefined ? '.shop-head' : '.note'} span[aria-hidden="true"]`,
    )?.textContent;
  };

  it.each([
    ['on the end screen', undefined],
    ['as a panel', () => {}],
  ])('is written the language’s way %s', (_where, onBack) => {
    expect(balance(16900, onBack)).toBe(locale === 'en' ? '16900' : `16${NNBSP}900`);
    cleanup();
    expect(balance(1204, onBack)).toBe('1204');
  });
});

describe.each(LOCALES)('the shop’s buttons in %s', (locale) => {
  const s = stringsFor(locale);

  /** The shop drawn, and the progress each tap would leave behind. */
  const shop = (): Progress[] => {
    const after: Progress[] = [];
    render(
      <Shop
        progress={progress}
        theme={theme}
        s={s}
        onProgress={(next) => after.push(next(progress))}
        onTerm={() => {}}
      />,
    );
    return after;
  };
  const wearButton = (id: string) => document.querySelector(`[data-wear="${id}"]`)!;

  it('are each named for their row, and no two alike', () => {
    shop();
    const expected = [
      ...UPGRADES.map((upgrade) => {
        const { name } = upgradeText(upgrade.id, s);
        const price = priceOf(progress, upgrade);
        return price === null ? s.ui.maxedUpgrade(name) : s.ui.buy(name, price);
      }),
      s.ui.takeOffPerk(perkText(worn.id, s).name),
      s.ui.wearPerk(perkText(spare.id, s).name),
    ];
    expect(expected).toContain(s.ui.maxedUpgrade(upgradeText(top.id, s).name));
    expect(new Set(expected).size).toBe(expected.length);

    const buttons = [...document.querySelectorAll('[data-buy], [data-wear]')];
    expect(buttons).toHaveLength(expected.length);
    buttons.forEach((button, i) => expect(button).toHaveAccessibleName(expected[i]));

    // Whatever else is a button here (a term in a note) must not share a name.
    for (const name of expected) expect(screen.getAllByRole('button', { name })).toHaveLength(1);

    const rows = [
      ...UPGRADES.map((upgrade) => upgradeText(upgrade.id, s).name),
      perkText(worn.id, s).name,
      perkText(spare.id, s).name,
    ];
    buttons.forEach((button, i) => {
      expect(button.getAttribute('aria-label')).toContain(rows[i]);
      // "Retirer, pressed" said two opposite things about one tap.
      expect(button).not.toHaveAttribute('aria-pressed');
    });
  });

  it('still print the short word, or the price', () => {
    shop();
    expect(wearButton(worn.id).textContent).toBe(s.ui.takeOff);
    expect(wearButton(spare.id).textContent).toBe(s.ui.wear);
    for (const upgrade of UPGRADES) {
      const price = priceOf(progress, upgrade);
      expect(document.querySelector(`[data-buy="${upgrade.id}"]`)?.textContent).toBe(
        price === null ? s.ui.maxed : `${price}`,
      );
    }
  });

  it('still put a perk on and take it off', async () => {
    const after = shop();
    await userEvent.click(wearButton(spare.id));
    await userEvent.click(wearButton(worn.id));
    expect(after).toEqual([equip(progress, spare.id), equip(progress, worn.id)]);
    expect(after.map((p) => p.equipped)).toEqual([[spare.id], []]);
  });
});
