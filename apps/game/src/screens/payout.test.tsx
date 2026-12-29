import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@content/locale';
import { COLOURS, POINT_SOURCES, RARITIES } from '@content/tuning';
import { NNBSP, stringsFor } from '@text/index';
import type { HudView } from '@view/view';
import { Arc } from '../ui/Arc';
import { Bars } from '../ui/Bars';
import { Payout } from './Payout';
import { SETTLEMENT } from '@theme/themes/settlement';

/**
 * The breakdown, pinned where it can lie.
 *
 * A chart's failure mode is not a crash — it is a picture that is wrong, which
 * nobody notices. So what is asserted here is arithmetic a reader can check:
 * the bar widths are shares of the LARGEST row, the tallest column of the arc
 * is the run's biggest harvest, and every source the engine can count has a
 * word in both languages.
 */

const summary = (
  over: Partial<NonNullable<HudView['summary']>> = {},
): NonNullable<HudView['summary']> => ({
  biggestHarvest: 9,
  biggestAt: 0.8,
  claims: 0,
  quests: 0,
  luck: 0,
  harvests: 3,
  tilesTaken: 1,
  pointsTaken: 2,
  points: {
    total: 10,
    byColour: { green: 4, yellow: 3, red: 2, blue: 1 },
    byRarity: { common: 6, magic: 3, unique: 1 },
    bySource: {
      matches: 5,
      power: 2,
      rare: 1,
      native: 1,
      pocket: 1,
      distance: 0,
      bounty: 0,
      caravan: 0,
    },
  },
  sitePoints: 0,
  ...over,
});

describe('Bars', () => {
  it('measures every bar against the largest row, not the total', () => {
    render(
      <Bars
        locale="en"
        rows={[
          { label: 'BIG', value: 10 },
          { label: 'HALF', value: 5 },
          { label: 'NONE', value: 0 },
        ]}
      />,
    );
    const widths = [...document.querySelectorAll<HTMLElement>('.bar-fill')].map(
      (el) => el.style.width,
    );
    expect(widths).toEqual(['100%', '50%', '0%']);
  });

  it('keeps a row worth nothing, so the list never changes shape', () => {
    render(<Bars locale="en" rows={[{ label: 'NONE', value: 0 }]} />);
    expect(screen.getByText('NONE')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
  });
});

/** The ledger and the bars, written the way the score over them is (2026-12-28). */
describe.each(LOCALES)('a large breakdown, in %s', (locale) => {
  const s = stringsFor(locale);
  const show = (n: number) => {
    const { container } = render(
      <Payout
        theme={SETTLEMENT}
        summary={summary({
          sitePoints: n,
          points: {
            ...summary().points!,
            byColour: { green: n, yellow: 0, red: 0, blue: 0 },
          },
        })}
        points={n * 2}
        reach={0}
        harvests={[]}
        s={s}
      />,
    );
    const texts = (selector: string) =>
      [...container.querySelectorAll(selector)].map((el) => el.textContent);
    return {
      rows: texts('.payout-row dd'),
      green: texts('.bar-value')[COLOURS.indexOf('green')],
    };
  };

  it('groups the rows, the total and the bars in French alone', () => {
    const [one, two] = locale === 'en' ? ['16900', '33800'] : [`16${NNBSP}900`, `33${NNBSP}800`];
    // Pops, sites, reach, claims, total.
    expect(show(16900)).toEqual({ rows: [one, `+${one}`, '+0', '+0', two], green: one });
  });

  it('leaves four digits closed', () => {
    expect(show(1204)).toEqual({ rows: ['1204', '+1204', '+0', '+0', '2408'], green: '1204' });
  });
});

describe('Arc', () => {
  it('draws one column per harvest and marks the biggest', () => {
    render(<Arc points={[1, 9, 3]} label="ARC" />);
    const bars = [...document.querySelectorAll('.arc-bar')];
    expect(bars).toHaveLength(3);
    expect(bars.filter((b) => b.classList.contains('arc-best'))).toHaveLength(1);
    expect(bars[1]?.classList.contains('arc-best')).toBe(true);
  });

  it('gives a harvest that scored nothing a floor, not a gap', () => {
    render(<Arc points={[0, 8]} label="ARC" />);
    const first = document.querySelectorAll('.arc-bar')[0];
    expect(Number(first?.getAttribute('height'))).toBeGreaterThan(0);
  });

  it('draws nothing for a run that never popped', () => {
    const { container } = render(<Arc points={[]} label="ARC" />);
    expect(container.innerHTML).toBe('');
  });
});

describe('Payout', () => {
  it('names every colour, rarity and source the engine can count', () => {
    render(
      <Payout
        theme={SETTLEMENT}
        summary={summary()}
        points={10}
        reach={0}
        harvests={[3, 9, 1]}
        s={stringsFor('en')}
      />,
    );
    const s = stringsFor('en');
    for (const source of POINT_SOURCES)
      expect(screen.getByText(s.payout.source[source])).toBeTruthy();
    for (const rarity of RARITIES) expect(screen.getByText(s.payout.rarity[rarity])).toBeTruthy();
    expect(document.querySelectorAll('.bars')).toHaveLength(3);
  });

  it('paints each colour bar in that colour, from the theme and not a literal', () => {
    render(
      <Payout
        theme={SETTLEMENT}
        summary={summary()}
        points={10}
        reach={0}
        harvests={[3]}
        s={stringsFor('fr-CA')}
      />,
    );
    const painted = [...document.querySelectorAll<HTMLElement>('.bar-fill')]
      .map((el) => el.style.background)
      .filter((bg) => bg !== '');
    for (const colour of COLOURS) expect(painted).toContain(`var(--tile-${colour})`);
    // Common is the plain bottom rung: no ink of its own.
    expect(painted).toContain('var(--magic)');
    expect(painted).toContain('var(--unique)');
  });

  it('shows no split at all for a run that banked nothing from pops', () => {
    render(
      <Payout
        theme={SETTLEMENT}
        summary={summary({ points: null })}
        points={0}
        reach={0}
        harvests={[]}
        s={stringsFor('en')}
      />,
    );
    expect(document.querySelectorAll('.bars')).toHaveLength(0);
  });

  it('adds the sites line only when sites were claimed', () => {
    const s = stringsFor('en');
    const { rerender } = render(
      <Payout theme={SETTLEMENT} summary={summary()} points={10} reach={0} harvests={[1]} s={s} />,
    );
    expect(screen.queryByText(new RegExp(s.payout.sites))).toBeNull();
    rerender(
      <Payout
        theme={SETTLEMENT}
        summary={summary({ sitePoints: 12 })}
        points={10}
        reach={0}
        harvests={[1]}
        s={s}
      />,
    );
    expect(screen.getByText(new RegExp(s.payout.sites))).toBeTruthy();
  });
});
