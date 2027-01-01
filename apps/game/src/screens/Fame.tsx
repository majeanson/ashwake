import { useMemo, useState } from 'react';
import { fmtInt, ordinal } from '@text/index';
import type { Strings } from '@text/Strings';
import { CONCEPT_ICON } from '@theme/icons';
import {
  dailiesOf,
  prehistory,
  runsOf,
  streamOf,
  type RunEntry,
  type TimelineEntry,
  type WorldEventEntry,
} from '@meta/timeline';
import type { RecordBook } from '@meta/records';
import { ONLY_WORLD } from '@meta/records';
import { perkText } from '@meta/progress';
import type { GoalId } from '@content/goals';
import type { WorldMemory } from '@meta/world';
import { FactGrid } from '../ui/FactGrid';
import { Atlas } from './Atlas';
import { Fold } from '../ui/Fold';
import { Icon } from '../ui/Icon';
import { Panel } from '../ui/Panel';
import { panelOf, tabOf, Tabs } from '../ui/Tabs';
import { SLOTS, type Slot } from '../shell/storage';

/**
 * THE HALL OF FAME (Stage 4, 2026-08-29).
 *
 * What this device has done, in three views of one store: the DIARY newest
 * first, the DAILY's own ladder, and the TOTALS that were the whole thing
 * before a diary existed.
 *
 * **A row opens.** Ashwake 1's finding was that a list of scores is a list of
 * numbers, and a list of numbers is not a memory — what makes a run come back
 * is its epitaph, its shape, and the board as it stood when it ended. So every
 * row is a disclosure, and rows written before a device kept detail simply
 * open with less rather than not opening at all.
 *
 * Hidden entirely on a device with no history: an empty hall of fame teaches
 * nothing and reads as something broken.
 */

type TabId = 'diary' | 'daily' | 'totals' | 'atlas';

type FameProps = {
  readonly timeline: readonly TimelineEntry[];
  readonly records: RecordBook;
  /** Every finished try at a daily, from the daily book: TOTALS count what the
   *  diary no longer holds. */
  readonly dailyTries: number;
  readonly s: Strings;
  readonly onBack: () => void;
  /**
   * The three worlds, for the TOTALS tab (2026-09-02).
   *
   * A hall of fame that reports only device-wide sums answers "how much" and
   * never "where", and the perk shelf in particular is per-world — so the only
   * place a player could see a perk they found on world 2 was by standing in
   * world 2. See the TOTALS block below.
   */
  readonly worlds: Readonly<Record<Slot, WorldMemory | null>>;
  /**
   * WATCH THIS RUN AGAIN (2026-09-23, Marc: *"every run in the hall of fame"*).
   *
   * Asked per row rather than handed a list, because whether a film is still
   * kept is a fact about the DISK and this screen is a screen: `App` answers
   * from `hasReplay`, and a row whose film has been shed — the cap, or the
   * ladder on a full phone — simply does not draw the door. Absent entirely
   * where nothing can be watched at all.
   */
  readonly onWatch?: ((at: number) => void) | undefined;
  readonly canWatch?: ((at: number) => boolean) | undefined;
  /**
   * THE ATLAS of the world the player is in, and its survey (2026-09-24).
   *
   * It lived in WORLDS, under the picker, where Marc never found it — asked
   * whether its door was too quiet, he wrote _"what is it"_, and then _"put it
   * in hall of fame somehow"_. So it is a tab here, beside the diary it
   * summarises, and it opens with one line saying what it is. Null on a device
   * with no world yet: no tab.
   */
  readonly atlas: { readonly world: WorldMemory; readonly survey: readonly GoalId[] } | null;
};

export function Fame({
  timeline,
  records,
  dailyTries,
  s,
  onBack,
  worlds,
  onWatch,
  canWatch,
  atlas,
}: FameProps) {
  const [on, setOn] = useState<TabId>('diary');
  // `null` slot: every world. The diary is the DEVICE's story, and the
  // per-world filter chips arrive with the crossing that makes them mean
  // something.
  const stream = useMemo(() => [...streamOf(timeline, null)].reverse(), [timeline]);
  const dailies = useMemo(() => [...dailiesOf(timeline)].reverse(), [timeline]);
  const runs = useMemo(() => runsOf(timeline, null), [timeline]);
  const book = records[ONLY_WORLD];
  /* A full phone drops the diary to save the run (`shed('timeline')`), so its
     rows alone would print RUNS 0 beside a best score that is still there
     (2027-01-01). Rows PLUS what they miss, so an unreadable book never shows
     less than the diary does. */
  const before = useMemo(
    () => prehistory(timeline, book?.runs ?? 0, dailyTries),
    [timeline, book, dailyTries],
  );
  /* Every perk this device holds, and which world it was found in. Flattened
     from the three worlds because a perk belongs to the world that found it —
     `Progress.found` is a per-world composite, so the device has no single
     shelf to read and this is the only place all three can be seen at once. */
  const found = useMemo(
    () =>
      SLOTS.flatMap((slot) =>
        (worlds[slot]?.perks ?? []).map((perk) => ({
          slot,
          perk,
          worn: worlds[slot]?.worn === perk,
        })),
      ),
    [worlds],
  );

  return (
    <Panel
      id="fame"
      title={s.ui.fame.title}
      back={s.ui.back}
      closeAll={s.ui.closeAll}
      onBack={onBack}
      tabbed={{ panelId: panelOf('fame', on), labelledBy: tabOf('fame', on) }}
      head={
        <Tabs
          base="fame"
          label={s.ui.fame.title}
          tabs={[
            { id: 'diary', label: s.ui.fame.diary },
            { id: 'daily', label: s.ui.daily },
            { id: 'totals', label: s.ui.fame.totals },
            ...(atlas === null ? [] : [{ id: 'atlas' as const, label: s.ui.fame.atlas }]),
          ]}
          on={on}
          onPick={setOn}
        />
      }
    >
      {on === 'atlas' && atlas !== null && (
        <>
          <p className="note">{s.ui.fame.atlasNote}</p>
          <Atlas world={atlas.world} s={s} survey={atlas.survey} />
        </>
      )}
      {on === 'diary' &&
        (stream.length === 0 ? (
          <p className="note">{s.ui.fame.emptyDiary}</p>
        ) : (
          stream.map((entry, i) => (
            <Row
              key={`${entry.at}-${i}`}
              entry={entry}
              s={s}
              onWatch={onWatch}
              canWatch={canWatch}
            />
          ))
        ))}

      {on === 'daily' &&
        (dailies.length === 0 ? (
          <p className="note">{s.ui.fame.emptyDaily}</p>
        ) : (
          dailies.map((entry, i) => (
            <Row
              key={`${entry.at}-${i}`}
              entry={entry}
              s={s}
              onWatch={onWatch}
              canWatch={canWatch}
            />
          ))
        ))}

      {on === 'totals' && (
        <>
          <FactGrid
            locale={s.locale}
            facts={[
              { label: s.ui.atlasRuns, value: runs.length + before.runs },
              { label: s.ui.stats.points, value: book?.bestPoints ?? 0 },
              {
                label: s.ui.ending.popped,
                value: (book?.tilesHarvests ?? 0) + (book?.pointsHarvests ?? 0),
              },
              { label: s.ui.daily, value: dailies.length + before.dailies },
            ]}
          />

          {/*
            THE THREE WORLDS, AND WHAT HAS BEEN FOUND IN THEM (2026-09-02).

            This tab was four device-wide numbers, which is the hall of fame
            answering "how much" and never "where". Ashwake 1 listed the worlds
            and the perks here for the reason the diary rows exist at all: a
            list of scores is not a memory. A perk found on world 2 three weeks
            ago is a thing that happened somewhere, and the shelf in the shop
            only ever shows the world you are standing in.

            Untouched worlds say so rather than being hidden: three slots is the
            shape of the game, and a list that showed two would be describing a
            different one.
          */}
          <section>
            <h2 className="fact-label">{s.ui.worlds}</h2>
            <ul className="survey">
              {SLOTS.map((slot) => {
                const world = worlds[slot];
                return (
                  <li key={slot}>
                    <Icon name={world === null ? 'notYet' : 'met'} />
                    <span>{s.ui.worldN(slot)}</span>
                    <b>
                      {world === null
                        ? s.ui.emptyWorld
                        : s.ui.worldTally(world.runs, world.bestPoints, world.farthestReach)}
                    </b>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h2 className="fact-label">{s.ui.perksFound}</h2>
            {found.length === 0 ? (
              <p className="note">{s.ui.noPerksYet}</p>
            ) : (
              <ul className="survey">
                {found.map(({ slot, perk, worn }) => (
                  <li key={`${slot}-${perk}`} className={worn ? 'met' : undefined}>
                    <Icon name="fame" />
                    <span>{perkText(perk, s).name}</span>
                    <b>{worn ? `${s.ui.worldN(slot)} · ${s.ui.worn}` : s.ui.worldN(slot)}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Panel>
  );
}

/**
 * One night, folded.
 *
 * The summary line is what a list needs — a score and the shape of the run —
 * and everything that makes it a memory rather than a number is inside. All
 * three kinds say both, a daily after its date and its try (2026-12-27).
 */
function Row({
  entry,
  s,
  onWatch,
  canWatch,
}: {
  readonly entry: TimelineEntry;
  readonly s: Strings;
  readonly onWatch?: ((at: number) => void) | undefined;
  readonly canWatch?: ((at: number) => boolean) | undefined;
}) {
  const when = new Date(entry.at).toLocaleDateString(s.locale);
  if (entry.kind === 'world') {
    return <p className="note">{`${eventWords(entry, s)} · ${when}`}</p>;
  }

  /*
   * BOTH DATES IN THE SAME ROW, IN THE SAME FORM (2026-09-02).
   *
   * A daily row printed `entry.date` — the raw `2026-09-02` a daily is keyed
   * by — directly beside `when`, which is the same kind of fact rendered
   * through `toLocaleDateString`. Two date formats in one line, one of them a
   * database key.
   *
   * `entry.date` is midnight UTC of that day; read back through the browser's
   * own parser it can land on the day before in a western timezone, so the
   * parts are handed to `Date` explicitly rather than parsed from the string.
   */
  const dayOf = (iso: string): string => {
    const [y, m, d] = iso.split('-').map(Number);
    if (y === undefined || m === undefined || d === undefined) return iso;
    return new Date(y, m - 1, d).toLocaleDateString(s.locale);
  };
  /*
   * AND A DAILY SAYS ITS DATE ONCE (2026-09-03).
   *
   * Localising `entry.date` above was right and it exposed a redundancy the
   * two formats had been hiding: a daily row was `DAILY · <date> · <try>` and
   * then `· <when>`, and a daily can only be played on its own day — so those
   * are the same date, and printing it as `2026-09-02` beside `2 sept. 2026`
   * was the only thing making them look like two facts.
   *
   * A daily's date IS its identity, so the title keeps it and the row drops the
   * timestamp. An ordinary run has no date of its own and keeps `when`, which
   * is the only thing placing it in a device's history at all.
   *
   * The score and the arc follow the try since 2026-12-27. Without them the row
   * said when and never how it went, and a daily stored before `detail` existed
   * opened onto nothing, so its score was printed nowhere.
   */
  /*
   * AND A SHARED BOARD SAYS WHOSE IT WAS (2026-09-09, Marc's ruling on
   * `NEXT.md` §1).
   *
   * A shared run left no trace at all until today. Its row leads with the SEED
   * because that is a shared board's only identity — it belongs to no world of
   * yours — the same way a daily's row leads with its date. The score, the arc
   * and the timestamp follow in the shape every other row uses, so the diary
   * reads as one list rather than three.
   *
   * `arc` is '' on a run that never popped, so empty parts are dropped before
   * the join: no kind is left with a doubled or a dangling `·`.
   */
  const score = fmtInt(entry.score, s.locale);
  const parts =
    entry.kind === 'daily'
      ? [s.ui.daily, dayOf(entry.date), ordinal(entry.try, s.locale), score, entry.arc]
      : entry.kind === 'shared'
        ? [s.ui.fame.shared(entry.seed), score, entry.arc, when]
        : [score, entry.arc, when];
  const summary = parts.filter((part) => part !== '').join(' · ');
  /*
   * AND A RUN'S MARKS, like Ashwake 1 (Marc, 2026-09-24: "show them like
   * ashwake 1"). The count rides on the summary line after the fame mark; the
   * words for each are in the opened row. See `ui.fame.marks`.
   */
  const marked = entry.kind === 'run' ? entry.highlights : [];

  return (
    <Fold
      summary={
        marked.length === 0 ? (
          summary
        ) : (
          /*
            ONE INLINE RUN, and the separator bound to the mark (2026-09-25,
            `pnpm audit:screens`). `summary` is a flex row, so the text and
            the `·` made one anonymous item and the mark another: a French
            row too long for one line wrapped INSIDE the text's item and left
            the `·` alone on a second line under the date.
          */
          <span>
            {summary}{' '}
            <span className="fame-tail">
              {'· '}
              <span className="fame-marked" aria-label={s.ui.fame.marks(marked.length)}>
                <Icon name={CONCEPT_ICON.fame} /> {marked.length}
              </span>
            </span>
          </span>
        )
      }
    >
      {entry.kind === 'run' && marked.length > 0 && (
        <ul className="fame-marks">
          {marked.map((h) => (
            <li key={h.kind}>
              <Icon name={CONCEPT_ICON.fame} /> {markWords(h, entry, s)}
            </li>
          ))}
        </ul>
      )}
      {entry.detail !== undefined && (
        <>
          {entry.detail.epitaph !== '' && <p className="note">{entry.detail.epitaph}</p>}
          {/* The board as it stood when it ended. Only the last twenty runs
              keep one — a diary that grows forever is a game that one day
              cannot save at all. */}
          {entry.detail.shot !== undefined && (
            <img src={entry.detail.shot} alt="" className="fame-shot" />
          )}
          {/*
            NINE FACTS, NOT FOUR (2026-09-13, Marc's ruling, `PASS.md` P7.7).

            Every finished run has always stored nine and this row printed
            four; the five added here are the run's SHAPE. `RunDetail`'s own
            docblock is the argument — it quotes Marc asking for *"a 'full
            detail' of the run"*, and *"the same facts `summariseRun` put on
            the screen the night it happened"*.

            The other option was deleting them: they are 24.5% of the diary
            blob, which is 0.45% of a 5 MB store at three hundred runs.
            Reclaiming half a per cent of a quota by throwing away facts Marc
            asked for is the wrong way round, so it went to him as a screen
            question and he ruled to print.

            `bigPop` carries two numbers in one cell because the biggest pop
            without its moment is half the fact: the arc above already DRAWS
            where it landed and the number had never been given. The
            composition is the catalogue's (`ui.fame.detail.bigPopAt`), never
            this file's — a screen hands over facts and is given words (D4).

            Ordered as the run happens: what it took, what it cashed, its best
            moment, what it claimed, what it carried out.
          */}
          <FactGrid
            locale={s.locale}
            facts={[
              { label: s.ui.stats.points, value: entry.score },
              { label: s.ui.atlasFarthest, value: entry.reach },
              { label: s.ui.fame.detail.placements, value: entry.detail.placements },
              { label: s.ui.ending.popped, value: entry.detail.harvests },
              { label: s.ui.fame.detail.popped, value: entry.detail.popped },
              {
                label: s.ui.fame.detail.bigPop,
                value: s.ui.fame.detail.bigPopAt(entry.detail.bigPop, entry.detail.bigPopAt),
              },
              { label: s.ui.fame.detail.claims, value: entry.detail.claims },
              { label: s.ui.fame.detail.quests, value: entry.detail.quests },
              { label: s.lesson.end.row.relic.name, icon: 'relic', value: entry.detail.relics },
            ]}
          />
        </>
      )}
      {/*
        THE RUN, PLAYED BACK (2026-09-23, Marc: *"every run in the hall of
        fame"*).

        Inside the fold rather than on the summary line, for the reason the
        detail block is: a row is a disclosure, and a control on a closed row
        is a control a thumb meets while scrolling a list. Drawn only where a
        film is actually kept — the store holds the newest fifty and the shed
        ladder gives them up first, so an old row is a row with facts and no
        film, and a door onto nothing is worse than no door.
      */}
      {onWatch !== undefined && canWatch?.(entry.at) === true && (
        <button
          type="button"
          className="fame-watch"
          data-action="watch-row"
          onClick={() => onWatch(entry.at)}
        >
          {s.ui.watchRun}
        </button>
      )}
    </Fold>
  );
}

/** One world event as its sentence, by the same split as `markWords`. No
 *  `default`, so an event added to the type is a type error here. */
function eventWords(e: WorldEventEntry, s: Strings): string {
  const words = s.ui.fame.event;
  switch (e.event) {
    case 'crossed':
      return words.crossed(e.n ?? null);
    case 'settled':
      return words.settled(e.slot);
    case 'awake':
      return words.awake(e.slot);
    case 'surveyed':
      return words.surveyed(e.slot);
    case 'all-finds':
      return words.allFinds(e.slot);
  }
}

/** One mark as its sentence: the screen picks the sentence by kind and hands
 *  over the numbers; the words are the catalogue's (D4). */
function markWords(h: RunEntry['highlights'][number], e: RunEntry, s: Strings): string {
  const n = h.n ?? 1;
  const m = s.ui.fame.mark;
  switch (h.kind) {
    case 'best-score':
      return m.bestScore(e.score);
    case 'best-reach':
      return m.bestReach(e.reach);
    case 'shrine':
      return m.shrine(n);
    case 'perk':
      return m.perk(n);
    case 'goal':
      return m.goal(n);
    case 'territory':
      return m.territory(n);
    case 'camp':
      return m.camp;
  }
}
