import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOALS } from '@content/goals';
import { LOCALES, pickLocale } from '@content/locale';
import { PERKS } from '@meta/progress';
import { newWorld, UNLOCKS, type WorldMemory } from '@meta/world';
import { NNBSP, stringsFor } from '@text/index';
import { Atlas } from './Atlas';

/**
 * What a world has BECOME, and whether the fractions mean anything.
 *
 * The atlas is seven numbers about a world, and two of them are fractions —
 * which is the shape that can be wrong while looking completely normal. FINDS
 * counted find HEXES claimed against the size of the PERK POOL, two different
 * things wearing one slash, so a world with six find hexes and five perks read
 * **`6/5`**. It came out of the three-hundred-run fixture's screenshot and it
 * is reachable in ordinary play by anyone who claims a sixth find: a find
 * grants a perk only while the shelf has room.
 */

const s = stringsFor(pickLocale(['en']));

const world = (over: Partial<WorldMemory> = {}): WorldMemory => ({ ...newWorld(7), ...over });

describe('the atlas fractions', () => {
  it('never counts a find past the pool it is a fraction of', () => {
    render(
      <Atlas
        world={world({
          // More find hexes claimed than there are perks to grant — a veteran
          // world, and the state that printed `6/5`.
          finds: ['1,0', '2,0', '3,0', '4,0', '5,0', '6,0'],
          perks: PERKS.map((p) => p.id),
        })}
        s={s}
      />,
    );
    expect(screen.getByText(`${PERKS.length}/${PERKS.length}`)).toBeInTheDocument();
    expect(screen.queryByText(`6/${PERKS.length}`)).toBeNull();
  });

  it('reads the hunt as what the world HOLDS, not what it has walked over', () => {
    render(<Atlas world={world({ finds: ['1,0', '2,0'], perks: ['openhand'] })} s={s} />);
    expect(screen.getByText(`1/${PERKS.length}`)).toBeInTheDocument();
  });

  it('counts shrines against the ledger that is actually spendable', () => {
    render(<Atlas world={world({ shrines: ['1,0', '2,0'] })} s={s} />);
    expect(screen.getByText(`2/${UNLOCKS.length}`)).toBeInTheDocument();
  });

  it('says nothing is unlocked on a world with no shrine woken', () => {
    render(<Atlas world={world()} s={s} />);
    expect(screen.queryByText(new RegExp(s.ui.atlasUnlocked))).toBeNull();
  });
});

/** A count is grouped; a fraction and a share are words already (2026-12-28). */
describe.each(LOCALES)('the atlas numbers, in %s', (locale) => {
  const s = stringsFor(locale);
  const cells = (bestPoints: number) => {
    const { container } = render(<Atlas world={world({ bestPoints })} s={s} />);
    return [...container.querySelectorAll('.fact-value')].map((el) => el.textContent);
  };

  it('writes a large best score the language’s way, and leaves the strings alone', () => {
    const seen = cells(16900);
    expect(seen[1]).toBe(locale === 'en' ? '16900' : `16${NNBSP}900`);
    expect(seen.slice(-2)).toEqual([`0/${UNLOCKS.length}`, `0/${PERKS.length}`]);
  });

  it('leaves four digits closed', () => {
    expect(cells(1204)[1]).toBe('1204');
  });
});

/**
 * The price beside a goal still open (2026-12-27).
 *
 * The row borrowed the end screen's sentence for relics a run has already
 * paid, so a goal nobody had met read "40 relics banked".
 */
describe.each(['fr-CA', 'en'])('the survey, in %s', (locale) => {
  const s = stringsFor(pickLocale([locale]));

  it('says what an open goal pays, and nothing beside a met one', () => {
    const [met, ...open] = GOALS;
    render(<Atlas world={world()} s={s} survey={[met!.id]} />);
    // Matched raw: the default normaliser flattens the no-break space in « 40 % ».
    const row = (goal: (typeof GOALS)[number]) =>
      screen.getByText(s.goal[goal.id], { normalizer: (text) => text }).closest('li')!;

    for (const goal of open) {
      expect(row(goal).querySelector('b')?.textContent).toBe(s.ui.surveyPays(goal.reward));
    }
    // The whole row, so a price in any element would show.
    expect(row(met!).textContent).toBe(s.goal[met!.id]);
    for (const goal of GOALS) {
      expect(row(goal).textContent).not.toContain(s.ui.ending.relicsBanked(goal.reward));
    }
  });

  it('counts one relic as one', () => {
    const words = locale === 'en' ? ['+1 relic', '+40 relics'] : ['+1 relique', '+40 reliques'];
    expect([s.ui.surveyPays(1), s.ui.surveyPays(40)]).toEqual(words);
  });
});
