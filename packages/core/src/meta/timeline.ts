import type { WorldMemory } from './world';

/**
 * The hall of fame's timeline (designed 2026-08-20 through Marc's own
 * prompts — the session the door's comments promised when the button
 * shipped). The door's first screen stated only what storage already knew;
 * this is the first thing the hall of fame keeps FOR ITSELF, and it breaks
 * the door's "nothing new is kept" birth rule on purpose: nothing existing
 * can be unrolled into a history (every other store is bests, unions and
 * running sums — `runs: 42` cannot become 42 entries), so a history has to
 * be kept as it happens or not at all.
 *
 * The contract, from the design session:
 *   - Every finished home run appends one tick; milestone runs carry their
 *     ✦ highlights on the same entry. Dailies join the store but render on
 *     their own tab. Crossings and settlings are their own entries — a
 *     world-scale moment is not a run.
 *   - Append-only, kept forever, never compacted. Entries are dated,
 *     self-describing events so a future backend (the leaderboard's own
 *     later session) could ingest the array unchanged.
 *   - A clean start: nothing retro-seeded. `prehistory` states what the
 *     device did before the record began, computed live from the aggregate
 *     stores rather than stored again.
 *
 * Pure by construction, like `daily.ts`: no `Date`, no storage — the shell
 * hands in `Date.now()` and strings, so everything here is testable to the
 * millisecond it is given.
 *
 * One honest limitation, accepted in design: highlight detection diffs the
 * world memory the run STARTED from against the memory it ends with, and a
 * reload reads that again from the disk, so a run resumed after a mid-run
 * reload will not badge moments from before the reload — the facts themselves are safe in `WorldMemory`; only
 * the ✦ on this row goes quiet. And a note on forward-compat: an OLDER
 * build's read-modify-write would silently drop entry kinds it refuses;
 * single-device, single-build in practice, so noted rather than coded for.
 */

/** One ✦ moment a run produced. `n` counts repeats (two territories). */
type HighlightKind =
  'best-score' | 'best-reach' | 'shrine' | 'perk' | 'goal' | 'territory' | 'camp';

type Highlight = { readonly kind: HighlightKind; readonly n?: number };

/**
 * The run's end screen, kept (2026-08-20, Marc: "a 'full detail' of the
 * run" behind every hall-of-fame row). The same facts `summariseRun`
 * (ui/view.ts) put on the screen the night it happened — including the
 * epitaph SENTENCE, stored finished so the diary needs no engine to
 * retell it. Optional on the entry: rows from before it existed stay
 * valid and open with what they have.
 */
export type RunDetail = {
  readonly placements: number;
  /** Pops taken, and tiles popped across them. */
  readonly harvests: number;
  readonly popped: number;
  /** The biggest single pop's points, and where it landed (0..1 of the run). */
  readonly bigPop: number;
  readonly bigPopAt: number;
  /** Destinations claimed on the board, and bounties collected. */
  readonly claims: number;
  readonly quests: number;
  /** Relics the run carried out. */
  readonly relics: number;
  /** The end screen's own cause-of-death sentence. */
  readonly epitaph: string;
  /** The board as the run ended, as a small `data:image/…` thumbnail
   *  (2026-08-26, C9 — "the museum gets pictures"). Optional twice over:
   *  rows from before it existed have none, and `capShots` strips it from
   *  older rows so the diary's pictures cannot outgrow their budget. */
  readonly shot?: string;
};

/** The most base64 a stored thumbnail may be — ≈ 17KB of image, decode
 *  refuses anything larger so one oversized write cannot bloat the diary. */
export const SHOT_CHAR_MAX = 24_000;

/** A finished home-world run: the timeline's tick. */
export type RunEntry = {
  /** Epoch ms, shell-supplied; displayed as a date, never sorted by. */
  readonly at: number;
  readonly kind: 'run';
  /** Which of the three world slots it was played in. */
  readonly slot: number;
  /** Which world that slot held at the time — a slot is reused after a
   *  crossing, so the seed is what keeps a per-world split possible later. */
  readonly worldSeed: number;
  readonly score: number;
  readonly reach: number;
  /** `arcSparkline` blocks; '' when the run never popped. */
  readonly arc: string;
  readonly highlights: readonly Highlight[];
  readonly detail?: RunDetail;
};

/** A finished daily try. Same store, its own tab — and since 2026-08-20
 *  it carries the same optional end-screen block a run tick does, so both
 *  tabs' rows open the same way (the fresh-eyes audit: "one tab's rows
 *  respond to taps and the other's don't, with nothing saying which"). */
export type DailyEntry = {
  readonly at: number;
  readonly kind: 'daily';
  /** 'YYYY-MM-DD' — the daily's identity. */
  readonly date: string;
  readonly score: number;
  readonly reach: number;
  readonly arc: string;
  /** Which confessed try this was. */
  readonly try: number;
  /** A new personal best for that date. */
  readonly best: boolean;
  readonly detail?: RunDetail;
};

/**
 * A finished run on somebody ELSE'S board (2026-09-09, Marc's ruling on
 * `NEXT.md` §1: *"1. yes"*).
 *
 * A shared link banked nothing at all — not a relic, not a record, and not the
 * fact that it happened. `settle`'s seed guard is right about every LEDGER
 * (ground unioned from a foreign geography is unremovable, and a link that paid
 * the person who opened it is a link people would post on purpose), and it was
 * over-broad about the DIARY: a diary is a record of what you did, and playing
 * a friend's board is a thing you did.
 *
 * It carries the SEED rather than a slot, because that is its whole identity —
 * a shared board belongs to no world of yours, and the seed is what lets a row
 * be recognised, re-shared, or matched against the sender's.
 *
 * **Not a `RunEntry` with a marker.** `runsOf` feeds the TOTALS tab's run
 * count and `prehistory`'s arithmetic, both of which are about this device's
 * OWN worlds; a shared run inside that filter would inflate every total and
 * make "runs before the record began" go negative. Its own kind is what keeps
 * the existing selectors honest by construction.
 */
type SharedEntry = {
  readonly at: number;
  readonly kind: 'shared';
  /** The board's seed — a shared run's only identity. */
  readonly seed: number;
  readonly score: number;
  readonly reach: number;
  readonly arc: string;
  readonly detail?: RunDetail;
};

/** A world-scale event that is not a run: leaving, arriving, or one of the
 *  three thresholds a run can push a world past (2026-08-26, F6 — the diary
 *  starts telling the world's story, not just the runs'): the last shrine
 *  woken (`awake`), the survey completed (`surveyed`), the last hidden find
 *  claimed (`all-finds`). */
export type WorldEventEntry = {
  readonly at: number;
  readonly kind: 'world';
  readonly event: 'crossed' | 'settled' | 'awake' | 'surveyed' | 'all-finds';
  readonly slot: number;
  /** Crossed: the world left behind. Settled: the world gained. */
  readonly worldSeed: number;
  /** Crossed: the dowry in relics. */
  readonly n?: number;
};

const WORLD_EVENTS: readonly WorldEventEntry['event'][] = [
  'crossed',
  'settled',
  'awake',
  'surveyed',
  'all-finds',
];

export type TimelineEntry = RunEntry | DailyEntry | SharedEntry | WorldEventEntry;
export type Timeline = readonly TimelineEntry[];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const HIGHLIGHT_KINDS: readonly string[] = [
  'best-score',
  'best-reach',
  'shrine',
  'perk',
  'goal',
  'territory',
  'camp',
];

const decodeHighlights = (v: unknown): readonly Highlight[] | null => {
  if (!Array.isArray(v)) return null;
  const out: Highlight[] = [];
  for (const h of v) {
    if (!isRecord(h)) return null;
    const kind = h['kind'];
    if (typeof kind !== 'string' || !HIGHLIGHT_KINDS.includes(kind)) return null;
    const n = h['n'];
    if (n !== undefined && !isCount(n)) return null;
    out.push(
      n === undefined ? { kind: kind as HighlightKind } : { kind: kind as HighlightKind, n },
    );
  }
  return out;
};

/** The optional end-screen block: absent on pre-detail rows, and decoded
 *  LENIENTLY — a malformed detail is dropped alone rather than costing the
 *  tick it rides on, because the row's own facts are the record and the
 *  detail is the record's footnote. */
const decodeDetail = (v: unknown): RunDetail | undefined => {
  if (!isRecord(v)) return undefined;
  const { placements, harvests, popped, bigPop, bigPopAt, claims, quests, relics, epitaph } = v;
  if (!isCount(placements) || !isCount(harvests) || !isCount(popped)) return undefined;
  if (!isCount(bigPop) || !isCount(bigPopAt) || !isCount(claims)) return undefined;
  if (!isCount(quests) || !isCount(relics) || typeof epitaph !== 'string') return undefined;
  // The thumbnail rides the same leniency the detail itself does: a shot
  // that is not a bounded image data-URL is dropped alone, never the facts
  // it rides on. `data:image/` is what an `<img src>` will be handed — the
  // prefix check is what keeps a corrupted (or hand-planted) string from
  // becoming a live URL in the diary.
  const shot = v['shot'];
  const goodShot =
    typeof shot === 'string' && shot.startsWith('data:image/') && shot.length <= SHOT_CHAR_MAX;
  return {
    placements,
    harvests,
    popped,
    bigPop,
    bigPopAt,
    claims,
    quests,
    relics,
    epitaph,
    ...(goodShot ? { shot } : {}),
  };
};

/** One stored entry, refused WHOLE if any field is missing or mistyped —
 *  a half-true row in a diary is worse than a missing one. */
const decodeEntry = (v: unknown): TimelineEntry | null => {
  if (!isRecord(v)) return null;
  if (!isCount(v['at'])) return null;
  const at = v['at'];

  if (v['kind'] === 'run') {
    const { slot, worldSeed, score, reach, arc } = v;
    const highlights = decodeHighlights(v['highlights']);
    if (!isCount(slot) || !isCount(worldSeed) || !isCount(score) || !isCount(reach)) return null;
    if (typeof arc !== 'string' || highlights === null) return null;
    const detail = decodeDetail(v['detail']);
    return {
      at,
      kind: 'run',
      slot,
      worldSeed,
      score,
      reach,
      arc,
      highlights,
      ...(detail === undefined ? {} : { detail }),
    };
  }

  if (v['kind'] === 'daily') {
    const { date, score, reach, arc } = v;
    const tryN = v['try'];
    const best = v['best'];
    if (typeof date !== 'string' || !isCount(score) || !isCount(reach)) return null;
    if (typeof arc !== 'string' || !isCount(tryN) || typeof best !== 'boolean') return null;
    const detail = decodeDetail(v['detail']);
    return {
      at,
      kind: 'daily',
      date,
      score,
      reach,
      arc,
      try: tryN,
      best,
      ...(detail === undefined ? {} : { detail }),
    };
  }

  if (v['kind'] === 'shared') {
    const { seed, score, reach, arc } = v;
    if (!isCount(seed) || !isCount(score) || !isCount(reach)) return null;
    if (typeof arc !== 'string') return null;
    const detail = decodeDetail(v['detail']);
    return {
      at,
      kind: 'shared',
      seed,
      score,
      reach,
      arc,
      ...(detail === undefined ? {} : { detail }),
    };
  }

  if (v['kind'] === 'world') {
    const { event, slot, worldSeed } = v;
    const n = v['n'];
    if (typeof event !== 'string' || !(WORLD_EVENTS as readonly string[]).includes(event))
      return null;
    if (!isCount(slot) || !isCount(worldSeed)) return null;
    if (n !== undefined && !isCount(n)) return null;
    const ev = event as WorldEventEntry['event'];
    return n === undefined
      ? { at, kind: 'world', event: ev, slot, worldSeed }
      : { at, kind: 'world', event: ev, slot, worldSeed, n };
  }

  return null;
};

/**
 * Untrusted input, like every stored thing — but a diary is refused by the
 * ENTRY, not by the book: one corrupt row must not cost the whole record,
 * so survivors are kept in stored order and the broken row alone is gone.
 */
export function decodeTimeline(raw: string | null): Timeline {
  if (raw === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.map(decodeEntry).filter((e): e is TimelineEntry => e !== null);
}

export const encodeTimeline = (t: Timeline): string => JSON.stringify(t);

/** Append-only is the whole contract; the trivial body is the point. */
export const appendEntry = (t: Timeline, e: TimelineEntry): Timeline => [...t, e];

/**
 * The pictures' budget (C9): only the newest `keep` rows keep their board
 * thumbnail — older rows lose the SHOT and nothing else, so the diary's
 * facts stay append-only forever while its pictures stay a bounded cost
 * (~10KB each against the storage audit's multi-MB budget). The one
 * deliberate exception to "never compacted", and it compacts only the
 * decoration. Identity-preserving when nothing is over budget.
 *
 * Every kind with a `detail` counts against the one budget. `world` is the
 * only kind ruled OUT, so a new kind cannot be forgotten the way `shared`
 * was: its pictures went uncapped. The whole diary is walked every time, so
 * one already over budget is trimmed by the next settle, with no migration.
 */
export function capShots(t: Timeline, keep: number): Timeline {
  let kept = 0;
  let changed = false;
  const out: TimelineEntry[] = [];
  for (let i = t.length - 1; i >= 0; i--) {
    const e = t[i]!;
    const d = e.kind === 'world' ? undefined : e.detail;
    if (d?.shot !== undefined && ++kept > keep) {
      const trimmed: { -readonly [K in keyof RunDetail]?: RunDetail[K] } = { ...d };
      delete trimmed.shot;
      out.push({ ...e, detail: trimmed as RunDetail } as TimelineEntry);
      changed = true;
    } else {
      out.push(e);
    }
  }
  return changed ? out.reverse() : t;
}

/**
 * What a run did that is worth a ✦, read as the diff between the world
 * memory the run started from and the memory it ended with — one call
 * at the one place runs end, instead of event calls sprinkled through the
 * codebase. Perks live device-wide in `Progress`, so their counts arrive
 * as numbers rather than as world fields.
 */
export function runHighlights(
  before: WorldMemory,
  after: WorldMemory,
  opts: {
    readonly points: number;
    readonly perksBefore: number;
    readonly perksAfter: number;
    readonly campStart: boolean;
  },
): readonly Highlight[] {
  const out: Highlight[] = [];
  const counted = (kind: HighlightKind, n: number): void => {
    if (n === 1) out.push({ kind });
    else if (n > 1) out.push({ kind, n });
  };

  if (opts.points > before.bestPoints && opts.points > 0) out.push({ kind: 'best-score' });
  if (after.farthestReach > before.farthestReach) out.push({ kind: 'best-reach' });
  counted('shrine', after.shrines.length - before.shrines.length);
  counted('perk', opts.perksAfter - opts.perksBefore);
  counted('goal', after.goalsMet.length - before.goalsMet.length);
  counted('territory', after.territories.length - before.territories.length);
  if (opts.campStart) out.push({ kind: 'camp' });
  return out;
}

/** The TIMELINE tab's data: home runs, one slot's or all (`null`). The
 *  caller reverses for newest-first — stored order IS the chronology. */
export const runsOf = (t: Timeline, slot: number | null): readonly RunEntry[] =>
  t.filter((e): e is RunEntry => e.kind === 'run' && (slot === null || e.slot === slot));

/** The world-scale entries, same filter contract as `runsOf`. */
export const worldEventsOf = (t: Timeline, slot: number | null): readonly WorldEventEntry[] =>
  t.filter((e): e is WorldEventEntry => e.kind === 'world' && (slot === null || e.slot === slot));

/** The TIMELINE tab's whole stream: runs and world events interleaved in
 *  stored order — a crossing sits between the run before it and the world
 *  after it, which is the story as it happened. */
export const streamOf = (
  t: Timeline,
  slot: number | null,
): readonly (RunEntry | SharedEntry | WorldEventEntry)[] =>
  t.filter((e): e is RunEntry | SharedEntry | WorldEventEntry => {
    // A SHARED run belongs to no slot, so it shows in the whole-device stream
    // and in no per-world one — asking "what happened in world 2" and being
    // told about a friend's board would be an answer to a different question.
    if (e.kind === 'shared') return slot === null;
    return (e.kind === 'run' || e.kind === 'world') && (slot === null || e.slot === slot);
  });

/** Runs on other people's boards, newest last — same filter contract as
 *  `dailiesOf`, and deliberately NOT part of `runsOf`: see `SharedEntry`. */
export const sharedOf = (t: Timeline): readonly SharedEntry[] =>
  t.filter((e): e is SharedEntry => e.kind === 'shared');

/** The DAILY tab's data. */
export const dailiesOf = (t: Timeline): readonly DailyEntry[] =>
  t.filter((e): e is DailyEntry => e.kind === 'daily');

/**
 * What the device did BEFORE the record began — the clean start's one
 * honest sentence, computed live rather than stored. `deviceRuns` is the
 * record book's device-wide count (it survives crossings, which summing
 * `WorldMemory.runs` would not); `dailyTries` is the DailyBook's summed
 * tries. Each minus what the timeline already holds, clamped at zero so a
 * deleted-elsewhere aggregate can never claim negative history.
 */
export function prehistory(
  t: Timeline,
  deviceRuns: number,
  dailyTries: number,
): { readonly runs: number; readonly dailies: number } {
  return {
    runs: Math.max(0, deviceRuns - runsOf(t, null).length),
    dailies: Math.max(0, dailyTries - dailiesOf(t).length),
  };
}
