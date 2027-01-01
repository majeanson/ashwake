import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOCALES, type Locale } from '@content/locale';
import { triesIn } from '@meta/daily';
import { ONLY_WORLD, type RecordBook } from '@meta/records';
import type { DailyEntry, RunEntry, TimelineEntry, WorldEventEntry } from '@meta/timeline';
import { newWorld } from '@meta/world';
import { NNBSP, stringsFor } from '@text/index';
import { DialogStack } from '../ui/dialog';
import { Fame } from './Fame';

/**
 * The TOTALS tab printed a world as three bare numbers (2026-12-23). It says
 * the catalogue's sentence now, the one WORLDS and the slot picker say.
 */
describe('the three worlds in the hall of fame', () => {
  it.each(LOCALES)('name their numbers, and an empty slot stays empty (%s)', (locale) => {
    const s = stringsFor(locale);
    const { container } = render(
      <DialogStack>
        <Fame
          timeline={[]}
          records={{}}
          dailyTries={0}
          s={s}
          onBack={() => {}}
          worlds={{
            1: { ...newWorld(7), runs: 41, bestPoints: 1334, farthestReach: 12 },
            2: null,
            3: null,
          }}
          atlas={null}
        />
      </DialogStack>,
    );
    fireEvent.click(screen.getByRole('tab', { name: s.ui.fame.totals }));
    const rows = [...container.querySelectorAll('.survey li b')].map((b) => b.textContent);
    expect(rows).toEqual([s.ui.worldTally(41, 1334, 12), s.ui.emptyWorld, s.ui.emptyWorld]);
  });
});

/** The words this room says for what it holds (2026-12-27). */
describe('the hall of fame says what happened', () => {
  const AT = new Date(2026, 11, 20, 12).getTime();
  const show = (
    locale: Locale,
    timeline: readonly TimelineEntry[],
    records: RecordBook = {},
    dailyTries = 0,
  ) => {
    const s = stringsFor(locale);
    const { container } = render(
      <DialogStack>
        <Fame
          timeline={timeline}
          records={records}
          dailyTries={dailyTries}
          s={s}
          onBack={() => {}}
          worlds={{ 1: null, 2: null, 3: null }}
          atlas={null}
        />
      </DialogStack>,
    );
    const facts = () =>
      [...container.querySelectorAll('.facts > div')].map((cell) => [
        cell.querySelector('.fact-label')?.textContent,
        cell.querySelector('.fact-value')?.textContent,
      ]);
    const notes = () => [...container.querySelectorAll('p.note')].map((p) => p.textContent);
    /** Each row as it reads closed. */
    const rows = () =>
      [...container.querySelectorAll('.fold > summary')].map((row) => row.textContent);
    return { s, facts, notes, rows };
  };
  const event = (over: Partial<WorldEventEntry>): WorldEventEntry => ({
    at: AT,
    kind: 'world',
    event: 'settled',
    slot: 2,
    worldSeed: 7,
    ...over,
  });
  const run: RunEntry = {
    at: AT,
    kind: 'run',
    slot: 1,
    worldSeed: 7,
    score: 455,
    reach: 6,
    arc: '▁▃█',
    highlights: [],
    detail: {
      placements: 30,
      harvests: 8,
      popped: 41,
      bigPop: 120,
      bigPopAt: 0.5,
      claims: 2,
      quests: 1,
      relics: 9,
      epitaph: '',
    },
  };

  const WORDS = {
    'fr-CA': {
      crossed: 'Tu as traversé vers un nouveau monde en emportant 85 reliques',
      settled: 'Un plateau que tu as gardé est devenu ton monde 2',
      runs: 'PARTIES',
      pops: 'RÉCOLTES',
      tiles: 'TUILES RÉCOLTÉES',
    },
    en: {
      crossed: 'You crossed to a new world carrying 85 relics',
      settled: 'A board you kept became your world 2',
      runs: 'RUNS',
      pops: 'POPPED',
      tiles: 'TILES POPPED',
    },
  } as const;

  it.each(LOCALES)('prints a world event as a sentence and a date (%s)', (locale) => {
    // Slot 0 is what `cross.ts` stores, and there is no world 0 to name.
    const { notes } = show(locale, [event({}), event({ event: 'crossed', slot: 0, n: 85 })]);
    const when = new Date(AT).toLocaleDateString(locale);
    // Whole rows, newest first, so a stored key has nowhere left to hide.
    expect(notes()).toEqual([
      `${WORDS[locale].crossed} · ${when}`,
      `${WORDS[locale].settled} · ${when}`,
    ]);
  });

  it.each(LOCALES)('says a crossing whose relics were never stored (%s)', (locale) => {
    const { s, notes } = show(locale, [event({ event: 'crossed', slot: 0 })]);
    expect(notes()[0]).toContain(s.ui.fame.event.crossed(null));
    expect(notes()[0]).not.toMatch(/reli[cq]|null/);
  });

  it.each(LOCALES)('says an empty diary and an empty daily tab plainly (%s)', (locale) => {
    const { s, notes } = show(locale, []);
    expect(notes()).toEqual([s.ui.fame.emptyDiary]);
    fireEvent.click(screen.getByRole('tab', { name: s.ui.daily }));
    expect(notes()).toEqual([s.ui.fame.emptyDaily]);
  });

  it.each(LOCALES)('names its counts with nouns, not with the buttons (%s)', (locale) => {
    const { runs, pops, tiles } = WORDS[locale];
    const { s, facts } = show(locale, [run], {
      [ONLY_WORLD]: {
        runs: 1,
        bestPoints: 455,
        tilesHarvests: 5,
        pointsHarvests: 3,
        arcSum: 0,
        arcRuns: 0,
      },
    });
    // The opened row: the pops beside the tiles they took, under two names.
    expect(facts()).toContainEqual([pops, '8']);
    expect(facts()).toContainEqual([tiles, '41']);

    fireEvent.click(screen.getByRole('tab', { name: s.ui.fame.totals }));
    expect(facts()[0]).toEqual([runs, '1']);
    expect(facts()[2]).toEqual([pops, '8']);
  });

  const day = (locale: Locale) => new Date(AT).toLocaleDateString(locale);
  const daily: DailyEntry = {
    at: AT,
    kind: 'daily',
    date: '2026-12-20',
    score: 1334,
    reach: 9,
    arc: '▂▅█',
    try: 2,
    best: true,
  };
  const SECOND_DAILY = {
    'fr-CA': `QUOTIDIEN · ${day('fr-CA')} · 2e`,
    en: `DAILY · ${day('en')} · 2nd`,
  } as const;

  it.each(LOCALES)('says a daily’s score and arc on the closed row (%s)', (locale) => {
    // One without its end screen, one with: the closed rows read the same.
    const { s, rows } = show(locale, [daily, { ...daily, at: AT + 1, detail: run.detail! }]);
    fireEvent.click(screen.getByRole('tab', { name: s.ui.daily }));
    // Whole rows, so a date printed twice would show.
    const row = `${SECOND_DAILY[locale]} · 1334 · ▂▅█`;
    expect(rows()).toEqual([row, row]);
  });

  it.each(LOCALES)('leaves no stray separator on a daily that never popped (%s)', (locale) => {
    const { s, rows } = show(locale, [{ ...daily, score: 0, arc: '' }]);
    fireEvent.click(screen.getByRole('tab', { name: s.ui.daily }));
    // A score of nothing is still a score.
    expect(rows()).toEqual([`${SECOND_DAILY[locale]} · 0`]);
  });

  it.each(LOCALES)('prints a run and a shared board as it always has (%s)', (locale) => {
    const { s, rows } = show(locale, [
      run,
      { at: AT, kind: 'shared', seed: 4242, score: 88, reach: 5, arc: '▁█' },
    ]);
    expect(rows()).toEqual([
      `${s.ui.fame.shared(4242)} · 88 · ▁█ · ${day(locale)}`,
      `455 · ▁▃█ · ${day(locale)}`,
    ]);
  });

  /** A full phone drops the diary to save the run, and TOTALS read 0 (2027-01-01). */
  describe('the totals outlive the diary', () => {
    const shelf = (runs: number): RecordBook => ({
      [ONLY_WORLD]: {
        runs,
        bestPoints: 1334,
        tilesHarvests: 200,
        pointsHarvests: 46,
        arcSum: 0,
        arcRuns: 0,
      },
    });
    /** RUNS and DAILY, as the tab prints them. */
    const totals = (
      locale: Locale,
      timeline: readonly TimelineEntry[],
      records: RecordBook,
      tries: number,
    ) => {
      const { s, facts } = show(locale, timeline, records, tries);
      fireEvent.click(screen.getByRole('tab', { name: s.ui.fame.totals }));
      const cells = facts();
      expect([cells[0]?.[0], cells[3]?.[0]]).toEqual([WORDS[locale].runs, s.ui.daily]);
      return [cells[0]?.[1], cells[3]?.[1]];
    };
    const fiveTries = triesIn({
      '2026-12-19': { best: 900, tries: 2 },
      '2026-12-20': { best: 1334, tries: 3 },
    });
    const shared: TimelineEntry = {
      at: AT,
      kind: 'shared',
      seed: 4242,
      score: 88,
      reach: 5,
      arc: '',
    };

    it.each(LOCALES)('counts what a cleared diary no longer holds (%s)', (locale) => {
      expect(totals(locale, [], shelf(41), fiveTries)).toEqual(['41', '5']);
    });

    it.each(LOCALES)('counts once what the diary and the books both hold (%s)', (locale) => {
      expect(totals(locale, [run, run, shared, daily], shelf(2), 1)).toEqual(['2', '1']);
    });

    it.each(LOCALES)('adds nothing twice after a cleared diary starts again (%s)', (locale) => {
      expect(totals(locale, [run, shared, daily], shelf(42), 6)).toEqual(['42', '6']);
    });

    it.each(LOCALES)('still counts the rows when the books are empty (%s)', (locale) => {
      expect(totals(locale, [run, run, daily], {}, 0)).toEqual(['2', '1']);
    });
  });

  /** The marks inside an opened row grouped a score its closed row did not (2026-12-28). */
  it.each(LOCALES)('writes a large score the language’s way on every row (%s)', (locale) => {
    const at = (score: number) => {
      const { s, rows, facts } = show(locale, [
        { ...run, score },
        { at: AT, kind: 'shared', seed: 4242, score, reach: 5, arc: '▁█' },
        { ...daily, score },
      ]);
      // POINTS, the opened run's first cell.
      const seen = { diary: rows(), points: facts()[0]?.[1] };
      fireEvent.click(screen.getByRole('tab', { name: s.ui.daily }));
      const dailies = rows();
      cleanup();
      return { ...seen, dailies };
    };
    const expected = (n: string) => ({
      diary: [
        `${stringsFor(locale).ui.fame.shared(4242)} · ${n} · ▁█ · ${day(locale)}`,
        `${n} · ▁▃█ · ${day(locale)}`,
      ],
      points: n,
      dailies: [`${SECOND_DAILY[locale]} · ${n} · ▂▅█`],
    });

    expect(at(16900)).toEqual(expected(locale === 'en' ? '16900' : `16${NNBSP}900`));
    expect(at(1204)).toEqual(expected('1204'));
  });
});
