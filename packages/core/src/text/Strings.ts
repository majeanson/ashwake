import type { Colour, PointSource, Rarity } from '@content/tuning';
import type { Locale } from '@content/locale';
import type { WareId } from '@content/caravan';

/**
 * Every sentence a player reads, as one typed object per language.
 *
 * The rule this file enforces (2026-08-28): **facts are computed in
 * `view/` and `meta/`; words are looked up here.** A catalogue function
 * takes numbers, names and booleans the caller has already worked out, and
 * returns a sentence — it never reads `GameState`, never checks a dial, and
 * never decides whether to speak. The conditions stay in one place (the
 * caller) so French and English cannot disagree about WHEN a sentence
 * applies, only about how it is worded.
 *
 * No library, no string keys: a missing French sentence is a type error in
 * `fr-CA.ts`, not an English fallback on a Québec phone. English (`en.ts`)
 * is the prose exactly as it was before this file existed, moved rather than
 * rewritten — the snapshots under `view/__snapshots__` are what say so.
 */

/** A lesson's name and its tappable spellings. Every lesson has these; the
 *  sentences are per-lesson below because each has its own variables. */
type LessonHead = {
  readonly name: string;
  /** UPPERCASE, longest first — what `tips.ts` alternates over. */
  readonly terms: readonly string[];
};

/** The concepts the registry teaches — the keys of the catalogue's lesson
 *  section, which is also the type of `Lesson.id`. */
export type TaughtId = keyof LessonStrings;

type LessonStrings = {
  /**
   * THE EXPEDITION (2026-10-13): what you are doing here, before any rule. Its
   * `core` is the shared `howItWorks` (the goal card quotes the same clause),
   * so what it keeps is the three lines that say what a run costs and what
   * comes home, and the marks of the board that are not rules (a wall, a legal
   * edge). It never fires as a card of its own: the story and the goal are its
   * delivery, and the manual is its home.
   */
  readonly expedition: LessonHead & {
    /** Three lines; the second composes with the shape-of-the-game clause. */
    readonly lines: readonly string[];
    readonly row: {
      /** A wall: the board's mark and the toast that names it share `core`.
       *  The row prints no name of its own: the sentence leads with it. */
      readonly wall: LessonHead & { readonly core: string };
      /** The glowing edge of a hex you may place on. */
      readonly legal: LessonHead & { readonly core: string };
    };
  };
  /**
   * RIPE (2026-10-14, Marc: the merged card was a wall of text): the half of
   * the old POP lesson that is about a TILE — it ripens when surrounded, shows
   * its worth, and touches its ripe neighbours in a pocket. What a pop does with
   * a pocket is POP's.
   */
  readonly ripe: LessonHead & {
    /** A tile ripens when surrounded, and shows its worth. */
    readonly ripens: string;
    /** What a pocket is. */
    readonly pocket: string;
    /** What a tile's worth counts. */
    readonly worth: string;
    /** What surrounds a ripening tile besides tiles; `red` counts stone. */
    readonly surroundsAsh: (red: string) => string;
    readonly surrounds: string;
    readonly row: {
      /** The ripe tile's ring; its sentence leads with its own name. */
      readonly ripeEdge: LessonHead & { readonly core: string };
    };
  };
  /**
   * POP (2026-10-13, split 2026-10-14): what cashing a ripe pocket pays and
   * leaves behind. Ripening and the pocket are RIPE's.
   */
  readonly pop: LessonHead & {
    /** The inflections of the verb, which wear the button's mark in prose
     *  (`Prose`'s TERM_MARK): a subset of `terms`. */
    readonly verb: readonly string[];
    readonly core: string;
    /** What a pop scores: the pocket's worth added up. */
    readonly paid: string;
    /** Waiting grows the pocket and costs tiles. */
    readonly wait: string;
    /** The draw lean, where a manual reader can find it (2026-09-03). Spoken
     *  only while pops pay luck and bias draws. */
    readonly lean: string;
    /** The timing choice, small-and-often against big-and-late (2026-09-04). */
    readonly when: string;
    readonly row: {
      readonly stone: LessonHead & {
        readonly coreAsh: (red: string) => string;
        readonly core: string;
      };
      readonly sizeBonus: LessonHead & {
        readonly coreCapped: (cap: number) => string;
        readonly core: string;
      };
      readonly reach: LessonHead & {
        readonly core: string;
        /** The multiplier rule, silent where `distanceStep` is zeroed. Shares
         *  its sentence with `view.stat.reach` (one constant per language). */
        readonly multiplier: (step: number) => string;
      };
    };
  };
  /**
   * MAGIC (2026-10-13): the two rarities are one concept, the way the fog is.
   * `core` is the magic rule; the unique rule is its row, and the card's own
   * sentence (what to do with one) is `card`. Both rules are shared constants
   * in each catalogue, read here and by `view.rarity`, so a tap on a tile and
   * the lesson say them one way.
   */
  readonly magic: LessonHead & {
    readonly core: string;
    /** First contact only: what to do with a rare tile in hand. */
    readonly card: string;
    readonly row: {
      readonly magic: LessonHead;
      readonly unique: LessonHead & { readonly core: string };
    };
  };
  /**
   * LUCK (2026-10-13) absorbs the purse's card: opening the purse raises THIS
   * lesson's card, and its rows are the purse's buttons (`view.purse` words,
   * read by the sheet itself too). `spend` is the sentence the purse card led
   * with, minus its shouting title.
   */
  readonly luck: LessonHead & {
    readonly core: string;
    /** First contact only. `lost` is `view.purse.lostPartly` or `lostAll`. */
    readonly spend: (lost: string) => string;
  };
  /**
   * THE RUN'S END (2026-10-13): the cost's clock, the last placement and the
   * relics a run leaves with are one concept. `rises` and the stat note share
   * the clock clause, so the two doors cannot say it two ways.
   */
  readonly end: LessonHead & {
    /** What a placement costs, and it holds under every dial. */
    readonly core: string;
    /** The direction of the curve, which a dial CAN flatten. */
    readonly rises: string;
    /** The arithmetic, for the DETAILS fold (the stat note's own curve clause,
     *  with the full stop a standalone beat requires). */
    readonly curveGrace: (base: number, grace: number, every: number) => string;
    readonly curvePlain: (every: number) => string;
    readonly row: {
      readonly relic: LessonHead & { readonly core: string };
    };
  };
  /**
   * THE CARAVAN (2026-09-30, Marc: _"add respective how to play, guide,
   * hints, etc. for caravans"_). A first-contact card the first time it is in
   * town, and a section of the manual. `core` holds under every dial; the
   * sizes, the visit and each ware are the DETAILS fold's, one sentence each.
   */
  readonly caravan: LessonHead & {
    readonly core: string;
    readonly try: string;
    /** What it means when the caravan does not take the pocket (the DETAILS fold). */
    readonly refused: string;
    /** First contact only: where to look for the moment to try. */
    readonly card: string;
    readonly sizes: (smallMin: number, smallMax: number, bigMin: number) => string;
    readonly visits: (every: number, away: number) => string;
    /** One ware, as the manual lists it: its name and its own note. */
    readonly ware: (name: string, note: string) => string;
  };
  /**
   * THE FOUR GROUNDS (2026-09-30), Ashwake 1's one card for all four (Marc,
   * 2026-08-27: _"teach all tiles at one in a beautiful tip"_). The lead is
   * `core`; each ground's row is `view.colour`'s own sentence, the one a
   * second tap on a card says.
   *
   * ONE SOURCE FOR EVERY GROUND SENTENCE (2026-10-13). The manual's COLOURS
   * tab (Marc, 2026-10-12: _"add more strategy in how to play towards
   * colours"_) used to be a block of its own, `strategy`, restating the rule's
   * numbers beside the rule. It is this lesson's now: the rule is
   * `colourLesson`, and what is left here is the judgement only. Functions
   * take numbers and names, never read state (D4), and the numbers come from
   * the live tuning so the tab cannot go stale.
   */
  readonly grounds: LessonHead & {
    readonly core: string;
    /** The sub-head over each ground's reason to take it. */
    readonly pickWhen: string;
    /** The sub-head over what undoes it. */
    readonly watchFor: string;
    /** The advice that holds for every ground. `n` is the direction's own
     *  ground names; `red` is null where no ground counts stone. */
    readonly general: {
      readonly pocket: string;
      readonly compare: (n: Readonly<Record<Colour, string>>) => string;
      readonly stone: (red: string | null) => string;
      readonly distance: string;
      readonly hand: string;
    };
    /** `ring` is what a tile ringed by its own colour is worth. */
    readonly green: { readonly pick: (ring: number) => string; readonly watch: string };
    /** `ring` is null where yellow counts distinct colours, which has no
     *  single full-ring figure to quote. */
    readonly yellow: { readonly pick: (ring: number | null) => string; readonly watch: string };
    readonly red: { readonly pick: (walls: boolean) => string; readonly watch: string };
    /** `cap` is the most its extra can reach; 0 where it is uncapped. */
    readonly blue: {
      readonly pick: (cap: number) => string;
      readonly watch: (cap: number) => string;
    };
  };
  readonly stash: LessonHead & {
    readonly coreMany: (slots: number) => string;
    readonly coreOne: string;
    readonly more: string;
  };
  /**
   * THE MAP (2026-10-13): the fog, its destinations and the lens are one
   * concept. It replaced eight lessons that each said one piece of it (cache,
   * site, shrine, territory, find, bounty, field, lens) and a manual block
   * (`ui.lensGuide`). `core` is the world's memory; `pays` is the one sentence
   * that ties the destinations together, and only the fired card prints it.
   * Each `row` is one thing on the map, with the manual-depth lines it keeps.
   */
  readonly map: LessonHead & {
    readonly core: string;
    /** The core where nothing is remembered — a daily, a shared board (2026-10-21). */
    readonly coreKept: string;
    /** First contact only: what every destination has in common. */
    readonly pays: string;
    /** DETAILS only: caches and sites come back every run. */
    readonly rearm: string;
    /** DETAILS only: one bounty open at a time. */
    readonly oneBounty: string;
    readonly row: {
      readonly cache: LessonHead & {
        readonly coreRing: (pays: number, perRing: number) => string;
        readonly core: (pays: number) => string;
      };
      readonly site: LessonHead & {
        /** What a site's second payout is called, where a button says it. */
        readonly bountyName: string;
        readonly core: (pays: number) => string;
        /** The bounty rule, this row's manual-depth line. */
        readonly bounty: (need: number, radius: number, bonus: number) => string;
      };
      readonly shrine: LessonHead & { readonly core: string };
      /**
       * The territory row, and the one sentence that has to know which KIND of
       * board it is being read on (2026-09-09).
       *
       * A territory pays four ways and three of them need a ledger: the field
       * it unfurls, `territoryTiles` into every later run's purse, +10 relics
       * on the crossing, and greeting a later run already yours. On a daily or
       * a shared board only the first is live — so `core` quoted the two dead
       * numbers and the word "for good", and never mentioned `territoryPays`,
       * the one number a territory there actually hands over. `pays` is the
       * same sentence for that board, and `lessons.ts` picks between them on
       * the dial rather than on a run kind, so it cannot disagree with what
       * the engine paid.
       */
      readonly territory: LessonHead & {
        readonly core: (radius: number, tiles: number, cap: number) => string;
        readonly pays: (radius: number, tiles: number) => string;
        /** Native ground, this row's manual-depth line (it was NATIVE GROUND). */
        readonly native: string;
      };
      /** A hidden find, which is a DESTINATION like the four above it. */
      readonly find: LessonHead & { readonly core: string };
      /** The lens: three lines, none of them a term (it was `ui.lensGuide`). */
      readonly lens: LessonHead & {
        readonly open: string;
        readonly hold: string;
        readonly read: string;
      };
    };
  };
  /**
   * LE SOL NATAL (2026-10-21): a card of its own, the first time native ground
   * is in view, flown to. It was the territory row's depth alone.
   */
  readonly native: LessonHead & {
    readonly core: string;
    readonly more: string;
    readonly card: string;
  };
  /**
   * THE KINDS OF RUN (2026-10-21, Marc: _"a small explainer of how it works"_,
   * then _"make sure the how to play is clear about those 3 types, make it a
   * section if necessary"_). A manual section of three rows — a world, the
   * daily, a shared board — and each row is also a `SaidCard`, told once per
   * device: the daily's and the shared board's the first time a device enters
   * one, the world's (_"WORLD being a plateau that grows over time, finding
   * uniques, etc. too as a third type"_) the first time a world opens over
   * ground a past run walked, when the growth it describes is on screen.
   */
  readonly kinds: LessonHead & {
    readonly core: string;
    readonly row: Readonly<
      Record<
        'world' | 'daily' | 'shared',
        LessonHead & { readonly lines: readonly [string, string, string] }
      >
    >;
  };
};

export type Strings = {
  readonly locale: Locale;

  /** The rules of the language itself, where a test needs them. */
  readonly typography: {
    /** What a whole sentence ends in. */
    readonly sentenceEnd: RegExp;
  };

  readonly lesson: LessonStrings;
  /** The clauses two or three doors share — see `view/lessons.ts`. */
  readonly luckCore: string;
  readonly rareStar: string;
  readonly lastGaspRule: string;
  /** The lens's invitation (Marc's wording, 2026-09-03). Two doors read it —
   *  the drip's LENS toast and the manual's fog section — so the gesture is
   *  never described two ways. */
  readonly lensHint: string;
  /** The first toast of a run: what to do with the tile in hand. One
   *  sentence (2026-10-12, Marc: the second one — what the faint number is —
   *  was too much on the first screen; it has its own door in the manual). */
  /**
   * THE FIRST RUN'S COACH (2026-10-12, Marc: _"take the user by the hand and
   * walk them through their actions and why they do it"_). One line per step,
   * each saying what to do and why, spoken while nothing else is.
   */
  readonly coach: {
    readonly place: string;
    readonly match: string;
    readonly grow: string;
    readonly pop: string;
    /** What a refused placement says while the first pocket waits to be popped. */
    readonly popFirst: string;
    /** The tour, after the first pop: build, cash the biggest, how it ends. */
    readonly build: string;
    readonly bank: string;
    readonly end: string;
  };
  /** The drip's one line on a poor hand: REDRAW exists, and what it costs. */
  readonly rerollHint: (cost: number) => string;
  /** The walk's one line on UNDO. */
  readonly undoHint: string;

  readonly view: {
    /**
     * "NAME: PERSONALITY." — the head of a colour's lesson.
     *
     * The WORDS and their punctuation, never the rule: `view#groundHead` still
     * decides whether a direction that named its ground after its power gets a
     * word at all. It lives here for the same reason as every colon (D4):
     * Québec French puts a narrow no-break space before one and
     * English does not, and that is a fact about a language.
     */
    readonly groundHead: (name: string, word: string) => string;
    readonly arc: { readonly late: string; readonly mid: string; readonly early: string };
    /**
     * What is left of the GUIDE LINE's sentences (2026-09-16).
     *
     * The line over the hand went on 2026-08-29 and its derivation
     * (`view.ts`'s `guideFor`) went on 2026-09-16; the seven sentences only it
     * spoke — the runway alarm in three moods, the bounty call in two, the
     * pockets-ready call in two — went with it. These three stayed because
     * other doors read them: `pockets` is the action bar's caption, and the
     * two `tilesSpare` sentences are said once a run by `shell/onceARun.ts`.
     */
    readonly guide: {
      /** Under the old fork: "POP for PTS" names the button the tiles half
       *  no longer earns. */
      readonly tilesSpare: string;
      /** Under `singlePayout`: one POP pays both halves, so the sentence says
       *  what is still worth wanting rather than which button to press. Said
       *  once a run by the toast (`shell/onceARun.ts`, 2026-09-16); the guide
       *  line that carried `tilesSpare` came off the screen on 2026-08-29. */
      readonly tilesSpareSingle: string;
      readonly pockets: (n: number) => string;
    };
    readonly destination: {
      readonly cache: (tiles: number) => string;
      readonly site: string;
      readonly shrine: string;
      readonly territory: string;
    };
    readonly hint: (destination: string, dist: number) => string;
    readonly glows: {
      readonly atEdge: (destination: string) => string;
      readonly past: (destination: string, beyond: number) => string;
    };
    readonly odds: (magic: number, unique: number) => string;
    readonly epitaph: {
      readonly broke: readonly ((placements: number, cost: number) => string)[];
      readonly walled: readonly ((placements: number) => string)[];
      readonly spent: (placements: number, unripe: number) => string;
    };
    readonly rarity: { readonly magic: string; readonly unique: string };
    readonly pocket: {
      readonly head: (count: number, worth: number) => string;
      readonly pays: (tiles: number, pts: number) => string;
      /**
       * `placedRate` and `rare` (Session 51) are the two flat terms added
       * beside the multiplied one — `worth × placedRate` for what was placed,
       * `rare.worth × rare.rate` as the jackpot on magic/unique tiles —
       * each `null` where its dial is off or its base is zero, so the old
       * three-term sentence is printed unchanged in every economy that has
       * neither. A bounty multiplies the whole sum, so a sentence with an
       * added term AND a bounty has to bracket the sum before the `×`.
       */
      readonly score: (
        worth: number,
        sizeBonus: number,
        multiplier: number,
        bounty: number | null,
        placedRate: number | null,
        rare: { readonly worth: number; readonly rate: number } | null,
      ) => string;
      readonly bar: (count: number, cap: number) => string;
      readonly bounty: (bonus: number) => string;
      readonly rares: (n: number) => string;
    };
    readonly harvest: {
      readonly head: (count: number, worth: number) => string;
      /**
       * The first pop a device ever makes, which is a CARD rather than a
       * toast (Marc's call, 2026-08-29).
       *
       * It teaches the one rule that changes how the rest of the run is
       * played and that nothing else says out loud: a popped pocket turns to
       * STONE, which still surrounds but never matches — so the ground you
       * have already cashed grows poorer, and the world stays rich farther
       * out. A toast is too quiet for a rule that reshapes the board.
       */
      /** `red` is QUARRY's name where it counts stone as a match, else null. */
      readonly firstPop: (red: string | null) => string;
      readonly bountyCollected: (bonus: number) => string;
      readonly bountyMissed: (bonus: number, need: number, radius: number) => string;
      readonly tiles: (
        tiles: number,
        perTile: number,
        worthPerExtra: number,
        depthRings: number | null,
      ) => string;
      /**
       * The score a pop banked, WITH its recipe (2026-09-02).
       *
       * It printed the bare number while the TILES line beside it spelled out
       * every term of its own arithmetic, so the smaller number was fully
       * explained and the one seventy times bigger was not. Marc's phone
       * caught it: a pocket paying `+113 tiles: 1 per tile, +1 more per 2
       * worth, +8 for the depth` and then, under nothing at all, `+8971 pts.`
       *
       * The BOUNTY belongs in HERE rather than only on its own line: the ×3 is
       * inside this number, and a separate sentence saying "collected" reads
       * as something that happened alongside the score rather than a term of
       * it. Its own line stays, because "collected" is still the news.
       *
       * `rate` is `pointsPerPop` as whole percent, and it is the term nothing
       * on screen has ever named: under the single payout a pocket's raw worth
       * is scaled before it is banked, which is why no product of the numbers
       * a player could see ever reached the total.
       */
      /**
       * The points a scoring pop paid, as the line the receipt's table sits
       * under (2026-09-25, Marc, of the one-sentence recipe: "this table
       * still needs work"). The terms themselves are `priceRows` — the same
       * rows the lens panel draws — so the receipt and the lens can never
       * price one pocket two ways.
       */
      readonly scored: (pts: number) => string;
      readonly luck: (gained: number, oddsRose: boolean) => string;
      readonly points: (
        pts: number,
        worth: number,
        count: number,
        sizeBonus: number,
        cap: number | null,
        multiplier: number,
        bounty: number | null,
        placedRate: number | null,
        rare: { readonly worth: number; readonly rate: number } | null,
      ) => string;
    };
    readonly purse: {
      readonly redraw: (cost: number) => string;
      readonly steer: (name: string, cost: number, draws: number) => string;
      /** A steer that GUARANTEES its colour (`steerSure`, 2026-09-29): the new hand
       *  is all of it, and `draws` more after the hand. */
      readonly steerSure: (name: string, cost: number, draws: number) => string;
      readonly forge: (cost: number) => string;
      readonly sacrifice: (pct: number) => string;
      readonly lostPartly: (pct: number) => string;
      readonly lostAll: string;
    };
    readonly stat: {
      readonly tiles: string;
      readonly points: string;
      readonly luck: (rate: number | null) => string;
      readonly reach: (step: number) => string;
      readonly costCurveGrace: (base: number, grace: number, every: number) => string;
      readonly costCurvePlain: (every: number) => string;
      readonly cost: (cost: number, curve: string) => string;
      readonly left: string;
    };
    /*
     * `colourWord` — the personality word `groundHead` paired with the
     * ground's name — was here and is gone (2026-08-29). The four power words are
     * per DIRECTION now, beside the ground names it already owned
     * (`Theme.powerNames`): one shared set could not be right for two fictions,
     * and two of its four entries — ASH, TIDE — were one direction's ground
     * names being spoken in every other direction's board.
     */
    readonly colour: {
      readonly green: (head: string, name: string, bonus: number) => string;
      readonly yellow: (head: string, bonus: number, all: boolean) => string;
      readonly red: (head: string, walls: boolean) => string;
      readonly blue: (head: string, every: number) => string;
    };
    readonly hex: {
      readonly cacheClaimed: string;
      readonly cache: (tiles: number) => string;
      readonly siteClaimed: string;
      readonly site: (pays: number, bonus: number) => string;
      readonly shrineDetourClaimed: string;
      readonly shrineDetour: string;
      readonly shrineClaimed: string;
      readonly shrineCrossing: (dowry: number) => string;
      /**
       * A shrine on a world whose ledger is finished, with no crossing on
       * offer (2026-09-01). Marc, of the board's tap answers: *"is it a good
       * shrine or one i dont need now?"* — this is the "one you do not need"
       * sentence, and without it `shrine(null)` promised "a system" that no
       * longer exists.
       */
      readonly shrineAwake: string;
      readonly shrine: (next: string | null) => string;
      readonly findClaimed: string;
      readonly find: string;
      readonly territoryClaimed: (radius: number, owns: string) => string;
      readonly territory: (radius: number, owns: string) => string;
      /**
       * A territory on a board with no ledger behind it: it pays TILES, and
       * the field it unfurls only outlives the run if the board is continued
       * as a world (2026-09-09). Chosen by `territoryPays` being raised,
       * which `shell/economy.ts` does for a daily and a shared board.
       */
      readonly territoryPays: (radius: number, owns: string, tiles: number) => string;
      /** What a territory with no colour yet is native to. */
      readonly someColour: string;
      readonly chainOut: (sentence: string) => string;
      readonly shimmers: string;
      readonly remembered: string;
      readonly dark: string;
      readonly wallBuildable: (mult: number) => string;
      readonly wall: string;
      readonly wallAsh: (standing: string, red: string) => string;
      readonly wallPlain: (standing: string) => string;
      readonly stone: (red: string) => string;
      readonly tile: (name: string, worth: number) => string;
      readonly open: string;
      readonly native: (name: string) => string;
    };
  };

  readonly perkRow: {
    readonly gain: (text: string) => string;
    readonly lose: (text: string) => string;
    readonly play: (text: string) => string;
  };
  readonly figure: {
    readonly ripen: string;
    readonly destinations: string;
    readonly place: string;
    readonly pop: string;
    readonly rare: string;
    readonly stash: string;
  };
  /*
   * `figure.hold` and `figure.held` were DELETED here on 2026-09-09.
   *
   * `figureCaption` is `s.figure[id]` and `FigureId` is the six figures the
   * manual draws — `hold` and `held` were never among them, so neither string
   * was reachable by any path. The dashed slot inside a figure is labelled
   * `s.ui.hold`, which is the control's own word and the one thing that should
   * label it.
   *
   * They are also how the naming collision hid: a catalogue that holds THREE
   * words for one mechanic (`stash`, `hold`, `held`) reads like three things.
   * `git log` is the archive.
   */

  readonly perk: Readonly<
    Record<
      'rootbound' | 'secondwind' | 'stonewalker' | 'wallbreaker' | 'openhand',
      {
        readonly name: string;
        readonly note: string;
        readonly gain: string;
        readonly lose: string;
        readonly play: string;
      }
    >
  >;
  readonly upgrade: Readonly<
    Record<
      'tiles' | 'odds' | 'world' | 'pace' | 'sense',
      { readonly name: string; readonly note: string }
    >
  >;
  /** The survey's announcement, wrapping a goal's own words. */
  /**
   * The two things a run says exactly ONCE, at their first occurrence.
   *
   * Not teaching — the teaching ledger is a device fact and these are true
   * again every run. NEW GROUND is the only moment the game marks a run as
   * having gone somewhere no run on this world ever has, and it is quiet
   * enough to miss without it.
   */
  readonly onceARun: {
    readonly newGround: string;
    readonly unique: string;
  };
  /**
   * A milestone the run was the one to finish, and what it PAID.
   *
   * The relics moved INTO the sentence on 2026-08-30, when the survey's payout
   * turned out to have no consumer anywhere in this body — `Goal.reward` was
   * written into `content/goals.ts`, detected, listed on the end screen and
   * never banked. A line saying a goal was met without saying what it was
   * worth is the version of that bug a player cannot tell from the real thing.
   */
  readonly goalMet: (goal: string, relics: number) => string;
  readonly goal: Readonly<
    Record<'reach20' | 'territories4' | 'known40' | 'shrinesAll' | 'perksAll', string>
  >;
  readonly unlock: Readonly<Record<'draft' | 'hold' | 'luck' | 'reach' | 'camp', string>>;
  /** One sentence per rung of `meta/shedLadder`, plus `lost` — the outcome
   *  where every rung was spent and the run went anyway. */
  readonly shed: Readonly<
    Record<'lastError' | 'otherReceipts' | 'replays' | 'timeline' | 'otherWorlds' | 'lost', string>
  >;
  readonly feature: Readonly<
    Record<
      'debug.overlay' | 'ui.sound' | 'ui.haptics' | 'board.awake' | 'ui.firstRun',
      { readonly label: string; readonly note: string }
    >
  >;

  /**
   * The hook: what this place is, why you go out, and why you come back
   * (Marc, 2026-08-29 — *"we need a little story, a small hook for this game
   * towards the settlement"*, and *"i want to go this way"*).
   *
   * Four sentences, and the ONLY story the game tells. It is the game's, not
   * a direction's, which is what lets the four directions be one fiction
   * rather than four: somebody stayed here and the plain took it back
   * (settlement), you go out into that plain with a light (torchlit), and
   * the survey is what you draw when you get home (daylight).
   *
   * **RETOLD 2026-09-03** (Marc: the Inheritance direction, played subtle —
   * a loop only implied, never stated): it is no longer certain who stayed
   * here, and some nights it is not certain it wasn't you. The ambiguity
   * costs nothing new, because it describes a thing the game already does —
   * this world's own ground remembers what you walked here before, across
   * every run on it — and a player who never notices the hint loses nothing:
   * the four lines still read as plain atmosphere if nobody points at them.
   *
   * **It promises nothing the game cannot do**, which is the rule this repo
   * keeps having to re-learn: a field, a stall, a cut in the rock and a road
   * are the four grounds a player is about to be dealt, and "more than it had
   * yesterday" is the world's own memory of the ground you walked — as is
   * the one new clause, "more than you remember leaving it". No lore about
   * who left, no vocabulary a lesson would then have to teach.
   *
   * The former standalone tagline's mood folded into the opening line
   * 2026-09-03, its instructional half ("place, ripen, pop, and push on")
   * dropped rather than kept — those are verbs a teaching card already
   * covers, and the one rule this passage holds to is that it teaches none.
   *
   * A tuple rather than a paragraph so the door (or wherever it prints) can
   * space them as separate lines and a missing one is a type error.
   */
  readonly story: readonly [string, string, string, string];

  /**
   * The game in two sentences, on the card that follows the story (2026-10-12,
   * Marc, from two strangers' feedback): what to do, and the one tension that
   * makes it a game. Plain words only — no pocket, no colour; those arrive
   * later, each at its own moment.
   */
  readonly howItWorks: string;

  readonly share: {
    readonly run: (name: string, pts: number, placements: number, arc: string) => string;
    readonly daily: (
      name: string,
      day: string,
      pts: number,
      reach: number,
      arc: string,
      tries: number,
    ) => string;
    /**
     * THE THREE LINES ON THE SHARE CARD (2026-09-02).
     *
     * The card is a picture, and a picture is still something a player reads —
     * so its words come from here like every other sentence. Ashwake 1 drew
     * `${points} pts` and `REACH ${n}` straight into the canvas, which is
     * exactly the mistake D4 exists to make impossible: a French player's run,
     * shared into a French chat, labelled in English.
     *
     * `cardSeed` is the run's own seed, printed small: it is what makes the
     * card a door rather than a boast. Absent on a daily, which plays a date
     * nobody outside this device's book could use.
     */
    readonly cardScore: (points: number) => string;
    readonly cardReach: (reach: number) => string;
    readonly cardSeed: (seed: number) => string;
  };
  readonly daily: {
    readonly badge: (
      day: string,
      record: { readonly best: number; readonly tries: number } | null,
      /**
       * Consecutive days played, ending today or yesterday. Zero means no
       * streak worth naming — a rider rather than a field, because "0 days in
       * a row" is a discouragement and an absence is not.
       */
      streak: number,
    ) => string;
  };
  /**
   * What the game says when a claim LANDS — the reward loop's own voice.
   *
   * Distinct from `view.hex`, which is what a landmark says when you TAP it:
   * that one describes a thing standing there, this one reports something that
   * just happened to you. Ashwake 1 kept these in its UI as hard-coded
   * English, which is why they did not travel with the rules.
   *
   * The MARK is not here. `receipts.ts` carries `LANDMARK_ICON` beside the
   * words, which is
   * the one authority on those marks — a catalogue that wrote its own would be
   * a second place for them to drift.
   */
  readonly claim: {
    readonly cache: (tiles: number) => string;
    readonly site: (pts: number, need: number, radius: number, bonus: number) => string;
    /** The same claims before the first run has explained them: the number only. */
    readonly cachePlain: (tiles: number) => string;
    readonly sitePlain: (pts: number) => string;
    readonly territory: (radius: number, owns: string) => string;
    /**
     * The same claim on a board that cannot keep it — a daily, or a shared
     * board's first run (2026-09-09).
     *
     * Two facts `claim.territory` cannot carry: the tiles it just paid, and
     * that the field is this run's unless the board is continued as a world.
     * The second one is the offer the ending is about to make, said at the
     * moment the player earns the reason to take it.
     */
    readonly territoryPays: (radius: number, owns: string, tiles: number) => string;
    readonly shrine: (unlock: string) => string;
    /** Past the end of the ledger, with nowhere onward to go. */
    readonly shrineAwake: string;
    /**
     * Past the end of the ledger, WITH the crossing on offer.
     *
     * The honest half is the second sentence and it was rewritten on Marc's
     * own evidence (2026-08-28): losing hard-found perks for 75 relics was
     * "not worth it", and the card had been saying the opposite. What stays
     * is the PLACE — the ground, the territories, the shrines woken here,
     * everything bought. The relics and the perks come with you.
     */
    readonly shrineCrossing: (dowry: number, carried: number) => string;
    /** The offer itself, and the arming word under it. */
    readonly crossLabel: (carried: number) => string;
    readonly crossArmed: string;
    readonly stay: string;
    /** A shared seed or a daily has no ledger to narrate. */
    readonly shrineDetour: string;
    readonly found: (perk: string, worn: boolean) => string;
    /** A find grants only what you do not already carry. */
    readonly findNothing: string;
  };

  /**
   * What the purse says when it has just been spent.
   *
   * Distinct from `view.purse`, which labels the BUTTONS: that one is an
   * offer, this one is a receipt. Ashwake 1's reason, verbatim: *"a reroll
   * that silently replaces three cards looks identical to a bug, so every
   * purchase pays out into the toast — the purse is a currency now, and a
   * currency you cannot see leaving is a currency you stop trusting."*
   */
  /**
   * THE CARAVAN (2026-09-29; `content/caravan.ts`). It comes to town wanting
   * a pocket of a size it never names (2026-09-30); the first pop that fits
   * buys a ware. Every number arrives as an argument — the catalogue never
   * reads the tuning.
   */
  readonly caravan: {
    /**
     * Where it is — `HudView.caravan`: not yet come, in town, gone. One voice
     * with `open` (2026-09-30, Marc: _"uniformize its entity"_): its name,
     * a dot, and the state, in capitals, beside the caravan's own mark.
     */
    readonly coming: string;
    readonly town: string;
    readonly left: string;
    /** Said on the pop that answers it: the wares owed. */
    readonly answered: (picks: number) => string;
    /** Said on a pop of three or more, in town, that it did not take. */
    readonly passed: string;
    /** Over the three wares. */
    readonly choose: string;
    /** More offers queued behind this one. */
    readonly waiting: (n: number) => string;
    /** Put the offer down and keep playing; it waits. */
    readonly later: string;
    /** The way back to a waiting offer. */
    readonly open: (n: number) => string;
    /** Said when a ware is taken. */
    readonly took: (name: string) => string;
    /** Each ware: a short name, and what it does for the rest of the run. */
    readonly ware: Readonly<Record<WareId, { readonly name: string; readonly note: string }>>;
  };
  readonly spent: {
    readonly reroll: (paid: number) => string;
    readonly steer: (name: string, draws: number, paid: number) => string;
    /** What a guaranteed steer paid out — see `view.purse.steerSure`. */
    readonly steerSure: (name: string, draws: number, paid: number) => string;
    readonly forge: (paid: number) => string;
    readonly tithe: (paid: number, relics: number) => string;
  };

  readonly backup: {
    readonly describe: (worlds: number, relics: number, date: string | null) => string;
    /**
     * Said when a pasted backup came out of Ashwake 1 (D3).
     *
     * Crossing bodies is a thing a player is TOLD is happening, not a thing
     * they work out afterwards from a world that came back under a new name.
     */
    readonly fromV1: string;
    /** Why a pasted thing was refused — the module's own rule is that a
     *  backup which silently does nothing is worse than no backup at all. */
    readonly refused: string;
    /** The same refusal for a chosen FILE, which has no braces to paste between. */
    readonly refusedFile: string;
    readonly paste: string;
    /** The button that opens the phone's own file picker. */
    readonly chooseFile: string;
    readonly saved: (how: 'shared' | 'downloaded' | 'copied') => string;
    readonly failed: string;
  };

  /**
   * The chrome's own words — declared now, consumed when the React chrome
   * exists (Stage 3). Every button face and tab name in one place, so the
   * screen cannot invent a word the manual does not use.
   */
  readonly ui: {
    readonly begin: string;
    readonly newRun: string;
    readonly mainMenu: string;
    readonly settings: string;
    readonly restart: string;
    /** The fold in SETTINGS that holds the dials a player sets once, or never (2026-10-23). */
    readonly advanced: string;
    readonly newWorld: string;
    readonly back: string;
    /** Leave every open panel at once — the escape hatch out of a deep stack. */
    readonly closeAll: string;
    readonly daily: string;
    readonly shop: string;
    readonly hold: string;
    /** The cluster's UNDO button: takes back the last placement. */
    readonly undo: string;
    /**
     * The stash, in words.
     *
     * `holdEmpty` and `holdSwap` are what a screen reader hears; the two
     * notes are what a sighted player gets when they tap a slot with nothing
     * selected. Ashwake 1 answered the empty hand here after a fresh-eyes
     * pass found HOLD saying nothing at all — and answered it in English,
     * on a screen a French player is holding.
     */
    readonly holdEmpty: string;
    readonly holdSwap: (ground: string) => string;
    readonly holdNothing: string;
    readonly holdTrades: string;
    readonly pop: string;
    /**
     * The other two ways to cash a pocket.
     *
     * Four harvest choices exist in the rules; this body offered two.
     * SACRIFICE burns a pocket for relics or luck — unreachable from the screen
     * until 2026-08-29, with `harvestBurn` computed in the view and read by
     * nobody. TAKE, the treasure payout, went the other way on 2026-09-24:
     * retired on Marc's ruling, with its label.
     */
    readonly sacrifice: string;
    /** What a burn pays, worded for whichever currency it pays in. */
    readonly relicsPaid: (n: number) => string;
    readonly luckPaid: (n: number) => string;
    readonly redraw: string;
    readonly forge: string;
    readonly sacrificeLuck: string;
    /** The same row once the purse holds enough to name what it would buy.
     *  A SENTENCE rather than a component gluing an arrow between two facts:
     *  "becomes" is a word, and which word it is belongs to a language (D4). */
    readonly sacrificeLuckFor: (relics: number) => string;
    /**
     * The MANUAL's tabs, and only the manual's.
     *
     * `after` used to be one of them and stopped being one on 2026-08-29, when
     * the three lessons it held moved beside the things they are about. It
     * survived because the HALL OF FAME borrowed it — for its own panel title,
     * for its tablist's name, and for the DIARY tab — and borrowed `hand` for
     * TOTALS on top of that. So the diary was labelled AFTER and the totals
     * were labelled HAND (2026-09-02).
     *
     * That is what a shared string bag does when two screens both need a word:
     * the second one takes whichever entry is closest, and the label stops
     * describing the thing under it. `fame` below is the hall of fame's own.
     */
    readonly tabs: {
      readonly start: string;
      readonly world: string;
      readonly hand: string;
      readonly grounds: string;
    };
    /** The hall of fame: what the room is called, and its two tabs. */
    readonly fame: {
      readonly title: string;
      readonly diary: string;
      readonly totals: string;
      /**
       * A diary row for a run on somebody else's board (2026-09-09).
       *
       * A shared run banked nothing at all, including the fact that it
       * happened; `settle`'s guard is right about every ledger and was
       * over-broad about the diary. The row has to say WHOSE board it was, and
       * the seed is a shared run's only identity — so the seed is in the
       * sentence rather than beside it, the way a daily's date is.
       */
      readonly shared: (seed: number) => string;
      /**
       * A RUN'S MARKS, shown the way Ashwake 1 showed them (Marc, 2026-09-24,
       * on the phone sheet: _"show them like ashwake 1"_ — his ruling on the
       * parked spine-vs-✦ question). `runHighlights` works out what made a run
       * worth remembering and `settle` stores it on every row; no screen read
       * it. The row's summary carries the fame mark and the count — the mark is
       * an icon, never a character in a sentence — and `marks` is what a
       * screen reader hears for it. `mark` is one line per kind for the opened
       * row; the screen picks by kind and the catalogue decides nothing (D4).
       */
      readonly marks: (n: number) => string;
      readonly mark: {
        readonly bestScore: (score: number) => string;
        readonly bestReach: (reach: number) => string;
        readonly shrine: (n: number) => string;
        readonly perk: (n: number) => string;
        readonly goal: (n: number) => string;
        readonly territory: (n: number) => string;
        readonly camp: string;
      };
      /**
       * A WORLD EVENT in the diary (2026-12-27): one sentence per
       * `WorldEventEntry` kind, which the row used to print as its stored key.
       * No full stop, because the date follows it the way it follows a run's
       * score.
       *
       * `crossed` takes no world number: `shell/cross.ts` stores slot 0, which
       * is none of the three worlds. Its relics are everything carried, the
       * dowry and the run's own, and null on a row that never said.
       */
      readonly event: {
        readonly crossed: (relics: number | null) => string;
        readonly settled: (world: number) => string;
        readonly awake: (world: number) => string;
        readonly surveyed: (world: number) => string;
        readonly allFinds: (world: number) => string;
      };
      /** What the diary and the daily tab say with nothing in them. A device
       *  that has only played dailies has an empty diary, so that sentence may
       *  not claim nothing was ever finished. */
      readonly emptyDiary: string;
      readonly emptyDaily: string;
      /** The ATLAS tab (2026-09-24), and the line that says what it is. */
      readonly atlas: string;
      readonly atlasNote: string;
      /**
       * THE RUN'S SHAPE, which every finished run kept and no screen printed
       * (2026-09-13, Marc's ruling, `PASS.md` P7.7).
       *
       * `RunDetail` stores nine facts and the expanded hall-of-fame row
       * showed four: the epitaph, the board's thumbnail, the pop count and
       * the relics carried out. The five here are the rest — how many tiles
       * it took, how many were cashed, the biggest single pop and where in
       * the run it landed, destinations claimed, bounties collected.
       *
       * The other option was DELETING them: they are 24.5% of the timeline
       * blob, which is 0.45% of a 5 MB store at three hundred runs. Marc
       * ruled to print, and `RunDetail`'s own docblock is why — it quotes
       * him asking for *"a 'full detail' of the run"*, and four of nine is
       * not that.
       */
      readonly detail: {
        readonly placements: string;
        readonly popped: string;
        readonly bigPop: string;
        /**
         * The biggest pop's points and how far through the run it landed, as
         * one value.
         *
         * `at` is the FRACTION the fact is stored as — `view/view.ts`'s
         * `biggestAt`, 0..1 of the run's placements — not a percentage. The
         * catalogue turns it into one, which is formatting rather than
         * deciding: the same job `fmtPct` does for every other number a
         * player reads, and the same reason the screen hands over the stored
         * fact rather than a prepared one (D4).
         */
        readonly bigPopAt: (points: number, at: number) => string;
        readonly claims: string;
        readonly quests: string;
      };
    };
    readonly language: string;
    readonly languages: Readonly<Record<Locale, string>>;
    readonly appearance: string;
    /** The absence of a choice: let the device decide. Hard-coded English in
     *  the settings panel until 2026-08-29, on the screen whose whole job is
     *  the language row directly above it. */
    readonly auto: string;
    readonly sound: string;
    /** The SETTINGS switch, which says what a tap on it would DO. Two
     *  sentences rather than one and an "on/off": a toggle whose label is its
     *  STATE has to be read twice, once to learn the state and once to work
     *  out what pressing it does. It stood on the board until 2026-08-30 and
     *  is one control in one room now — see `Camera`. */
    readonly soundOn: string;
    readonly soundOff: string;
    /**
     * The board's one door out (2026-08-30).
     *
     * It replaced a ♪ and a `?` in the camera cluster, which were two buttons
     * for two rooms MORE already lists. The board is the thing this game is
     * trying to give the screen to; every control floating over it has to earn
     * the pixels, and one door that reaches everything beats two that reach a
     * room each.
     */
    readonly menu: string;
    /**
     * THE MENU'S OWN HEADINGS (2026-09-08, Marc: *"overall there is too much
     * buttons, need to layerize things properly"*).
     *
     * Ten rows in one column, in the order they were added over three weeks —
     * a pile rather than a screen. Three groups now, and they are the three
     * questions somebody opens this panel with: where do I go, what have I
     * done, and what is this phone set to. `device` is the same word
     * `thisDevice` uses, because it names the same idea one level down.
     */
    readonly menuGroups: {
      readonly play: string;
      readonly record: string;
      readonly device: string;
    };
    /**
     * The board's LUCK button, said out loud.
     *
     * The button is a mark and a number, which reads as "12" to a screen
     * reader and says nothing about what it opens. It moved out of the action
     * bar and up beside the view button on 2026-08-30, so it is also no longer
     * next to anything that explains it.
     */
    readonly luckPurse: (luck: number) => string;
    readonly replayTutorial: string;
    /** The disclosure a manual section folds its finer print into. */
    readonly details: string;
    /** The front door's own disclosure: the three-sentence hook, folded so a
     *  stranger free to skip it is not made to scroll past it first. */
    readonly theStory: string;
    /** The heading of the card that says what to do (`goal`). */
    readonly theGoal: string;
    /** The door into the manual, from MORE and from the board's `?`. */
    readonly howToPlay: string;
    /**
     * The camera cluster's ONE view button (2026-08-29).
     *
     * Its label always names where it will GO, never where it is — a button
     * that says its destination never has to be read twice. One control that
     * cycles rather than four that crowd the board, which is Ashwake 1's
     * argument for the cluster restated: a phone already has a pinch.
     */
    /** Said when a hidden find grants a perk — the shelf gaining one. */
    readonly perkFound: (name: string) => string;
    /** Said when a shrine woke a system for this world. */
    readonly woke: (what: string) => string;
    /**
     * The end screen's way back onto the board it just ended (2026-08-30).
     *
     * It captioned a PNG until then — a snapshot taken at the last dispatch and
     * shown as a picture. Marc: *"the ground you walked 'picture' is ugly, i
     * dont want a picture i want to actual screengame where we can move
     * around."* So it is a door now, and the same words open it.
     */
    readonly theMap: string;
    /** And the way back out of it, to the numbers. */
    readonly backToEnding: string;
    /**
     * WATCHING A RUN AGAIN (2026-09-23, Marc: *"i'd like to be able to replay
     * the pops and tile placements too"*).
     *
     * `watchRun` is the door — on the end screen, and on any hall-of-fame row
     * whose film is still kept. `watchSkip` ends one; `watching` is the bar
     * over the board while it plays, and it takes the two numbers because a
     * film with no progress on it is a film a player cannot tell is nearly
     * over.
     */
    readonly watchRun: string;
    readonly watchSkip: string;
    readonly watching: (step: number, of: number) => string;
    /**
     * THE VIEW BUTTON'S THREE STOPS (2026-09-08, Marc: *"Revise all 3 camera
     * modes so the third one is always 'my own custom view' ... Other two would
     * be 2d of 'our own custom view' and our default one"*).
     *
     * FIT and HERE are gone with the views they named: both were the button's
     * own opinions, and a cycle made only of those is one an arranged board
     * cannot be got back from. Each word is a DESTINATION, which is the rule
     * this button has followed since it was one button.
     */
    readonly camera: {
      /** Straight down and squared up, at the player's own pan and zoom. */
      readonly flat: string;
      /** The direction's own angle, board framed whole. */
      readonly home: string;
      /** The board as their own hands last left it. */
      readonly mine: string;
    };
    /**
     * The SHARPNESS dial (2026-09-04, Marc, on a phone: *"bad quality
     * pixels"*). `label` names it and `note` is the one sentence explaining
     * what the number trades against what.
     *
     * It lived on the board beside the camera button until 2026-09-08 — *"put
     * netteté button into settings"* — because it is a dial you set once for a
     * phone, not a thing you do while playing.
     *
     * `value` is the number beside the slider, and what the slider tells a
     * screen reader.
     */
    readonly sharpness: {
      readonly label: string;
      readonly value: (scale: number) => string;
      readonly note: string;
    };
    /**
     * The board, said out loud (2026-08-29).
     *
     * Everything here exists because the board grew a KEYBOARD — a marker that
     * arrows walk and Enter acts on — and a control nobody can be told about
     * is a control nobody uses. `label` names the board for a screen reader,
     * `reach` is the sentence it reads on arriving there, and `keys` is the
     * same contract written out for the manual, on a desktop, where there is
     * room for it.
     *
     * Sentences rather than a table of glyphs and captions, deliberately: the
     * key names ARE words in each language (Entrée, Page précédente), and a
     * catalogue that handed the app a caption and let the app supply the key
     * would be the app deciding half of what a player reads.
     */
    readonly board: {
      readonly label: string;
      readonly reach: string;
      readonly keys: {
        readonly title: string;
        readonly move: string;
        readonly act: string;
        readonly pan: string;
        readonly zoom: string;
        readonly turn: string;
        readonly lean: string;
        readonly view: string;
        readonly cards: string;
        readonly hold: string;
        readonly undo: string;
        readonly mouse: string;
      };
    };
    /** The front door when a run is already in progress. */
    readonly resume: string;
    /**
     * What the world's territories are paying THIS run (2026-09-02).
     *
     * `startingPerk` says in its own docblock that it is exported so the UI can
     * explain why the purse is not the number on the shelf, because "a perk
     * nobody can see is indistinguishable from a bug" — and nothing in this
     * body ever said it. It is the one thing territories do between runs.
     */
    readonly fromTerritories: (tiles: number) => string;
    /** What a card is dismissed with, once it has been read. */
    readonly gotIt: string;
    /** What a card that goes on to a second page is advanced with. */
    readonly cardNext: string;
    /** The word on a chip that offers a lesson without interrupting (`DOTS`). */
    readonly newChip: string;
    /** The heading over everything that can destroy something. */
    readonly thisDevice: string;
    /** Said where nothing can be kept — a private window, storage blocked. */
    readonly noStorage: string;
    readonly backUp: string;
    readonly restore: string;
    readonly restoreArmed: string;
    readonly resetAll: string;
    readonly resetAllArmed: string;
    /**
     * THE OTHER THREE ARMED CONFIRMATIONS (2026-09-02).
     *
     * `restoreArmed`, `resetAllArmed` and `crossArmed` are spelled out in full
     * — they name the consequence, which is the whole point of an armed
     * control: the second tap has to say what it costs. Three more were built
     * in the components instead, as `` `${s.ui.restart}?` `` and friends: a
     * label with a question mark glued on, which asks "restart?" rather than
     * saying what restarting throws away.
     *
     * It also put punctuation in a screen. French happens to take no narrow
     * space before `?` (OQLF, unlike France), so it looked right — and it
     * looked right by luck rather than by rule, which is exactly what D4
     * exists to stop.
     *
     * `newWorldArmed` takes the world's number because the panel's own
     * confirmation should name which of the three is about to go.
     */
    readonly restartArmed: string;
    readonly replayTutorialArmed: string;
    /** REPLAY THE TUTORIAL with all three worlds taken and none of them the tutorial. */
    readonly tutorialNoRoom: string;
    readonly newWorldArmed: (n: number) => string;
    /** The three, as a heading. Distinct from `newWorld`, which is the
     *  destructive action inside that panel rather than the panel itself. */
    readonly worlds: string;
    /** One world of the three, by number. */
    readonly worldN: (n: number) => string;
    /**
     * The perk hunt, across all three worlds — the hall of fame's TOTALS tab.
     *
     * A perk belongs to the world that found it, so the shop's shelf only ever
     * shows the world you are standing in. This is the one place all three can
     * be seen at once, which is what makes a find on world 2 a thing you can
     * still point at a month later.
     */
    readonly perksFound: string;
    readonly noPerksYet: string;
    /**
     * The atlas: what a world has become, in the panel that holds it.
     *
     * Ashwake 1 kept these as a block in the manual's MENU tab, and its
     * reason travels: a RECORD is a different kind of fact from the six
     * numbers you are playing against right now, and a best sitting in a
     * header slot is one wearing the other's clothes.
     */
    readonly atlasRuns: string;
    readonly atlasBest: string;
    readonly atlasFarthest: string;
    readonly atlasKnown: string;
    readonly atlasTerritories: string;
    readonly atlasShrines: string;
    readonly atlasFinds: string;
    readonly atlasUnlocked: string;
    /** The five world goals, met and unmet — the atlas's own fold. */
    readonly survey: string;
    /**
     * What a goal still open WILL pay, beside it in the survey (2026-12-27).
     *
     * Not `ending.relicsBanked`, which the row borrowed: that one says a
     * finished run has already paid. The words are `goalMet`'s own, so the
     * price a goal shows is the price the ending announces.
     */
    readonly surveyPays: (relics: number) => string;
    /**
     * The atlas, headed on the END SCREEN (2026-09-01).
     *
     * The ending already carries a stat grid of the RUN, so the world block
     * under it needs a word saying whose numbers those are. In the WORLDS
     * panel the panel title does that job and there is no head at all.
     */
    readonly thisWorld: string;
    /**
     * What a played world has to show, in one line: runs, best score, farthest
     * reach (2026-12-23). Three screens list the worlds and each spelled this
     * itself, two with only the reach named and one with three bare numbers.
     * The world's own name stays outside it, because the hall of fame prints
     * that in a column of its own.
     */
    readonly worldTally: (runs: number, best: number, reach: number) => string;
    /** A slot nobody has played yet. */
    readonly emptyWorld: string;
    /** Marks the world the run in progress is on. Empty on a daily, where
     *  the player is not in a world at all. */
    readonly hereNow: string;
    /**
     * WHICH GAME YOU ARE IN (2026-09-02).
     *
     * There are three modes and this body named none of them. A `?seed=` link
     * is the ordinary way a stranger meets Ashwake — it is what SHARE hands
     * out — and the recipient landed on an unchanged front door, began, played
     * a run on somebody else's world, banked nothing, and was never told that
     * was the deal. Ashwake 1 said so in three places, and START is the one it
     * argued about hardest, because a shared link's recipient is exactly the
     * person reading a manual for the first time.
     *
     * `now` is which one you are in and is the only line always shown. The
     * other three fold: they are a reference, not a lesson.
     */
    readonly which: {
      readonly title: string;
      readonly nowWorld: string;
      /**
       * What does NOT apply on a daily or a shared board.
       *
       * These two said "nothing below about KEEPING or buying applies here"
       * until 2026-09-09, and keeping now does: the ending offers to continue
       * the board as one of the three worlds, carrying the ground walked and
       * the territories claimed. Buying is still the honest half — a board
       * with no ledger is played on the shipped dials, with no upgrade, no
       * unlock and no perk, which is what makes a shared score comparable.
       */
      readonly nowShared: string;
      readonly nowDaily: string;
      readonly world: string;
      readonly shared: string;
      readonly daily: string;
      /** SHARE, on the ending, is what turns a run into such a link. */
      readonly howToShare: string;
      /**
       * THE SAME TWO FACTS, SHORT ENOUGH FOR A DOOR (2026-09-09).
       *
       * `shared` and `daily` above are the MANUAL's sentences: a reader who
       * opened WHICH GAME wants the whole deal, and 190 characters is the
       * right length there. The FRONT DOOR printed the same paragraphs — so
       * the first screen anybody sees, and the screen a public link lands on,
       * asked a stranger to read seven lines about run modes before their
       * first tap.
       *
       * Measured rather than judged: `which.shared` was the longest string on
       * any screen a player is trying to ACT on, with `settleNote` under it
       * and a second button between them.
       *
       * One sentence each. What a door owes is the deal in a breath — this
       * board is not yours to keep, and nothing you buy applies — and the
       * manual is one tap away for the rest. Two sentences rather than a
       * truncation of one, because a door and a reference page are two
       * different jobs and D4 says the catalogue holds the sentence each
       * needs.
       */
      readonly doorShared: string;
      readonly doorDaily: string;
    };
    /**
     * BEGIN, on a door that is not this device's own world.
     *
     * The button said BEGIN whatever board was behind it, so the loudest
     * control on the screen was the one place the mode could have been named
     * and was not.
     */
    readonly beginShared: string;
    readonly beginDaily: (day: string) => string;
    /** A shared link on a device that has never finished a run: the tutorial first. */
    readonly learnFirst: string;
    readonly learnFirstNote: string;
    /** One line under the logo: what this is and how long it takes (2026-10-23). */
    readonly pitch: string;
    /**
     * The onward invitation, beside SHARE on a run that arrived by link.
     *
     * A recipient gets the same SHARE button as everybody and the chain
     * propagates; nothing ever said so. One quiet line, next to the button that
     * acts on it.
     */
    readonly cameByLink: string;
    /**
     * THE ENDING'S HEADLINE AND ITS LEDGER (2026-09-02).
     *
     * The audit of this body against Ashwake 1 found the end screen was where
     * the most had been lost, and all of it the same kind of thing: facts the
     * game had already computed and then declined to say.
     *
     * - `settle` folded the run into the record book and threw the answer away,
     *   so a run that beat the standing best said nothing. It is the one line
     *   on this screen a player might screenshot.
     * - `shortOfBest` rather than restating the best beside a run that missed
     *   it: Ashwake 1's ruling, and the reason is that "how far short" is the
     *   question and "best 480" is not an answer to it. Silent where there is
     *   no standing best at all, which a shared-seed replay on a fresh device
     *   has: "0 short of best" under a score is a line lying twice.
     * - `run` and `try` name WHICH run this was. A daily counts tries and
     *   confesses them, per the design's own honesty rule.
     * - `relicsBanked` is what the run pays into the roguelite, as distinct
     *   from the score. `endingPayout` has computed it since the rules were
     *   lifted and nothing printed it.
     */
    readonly ending: {
      /**
       * WHAT THIS SCREEN IS, said once, in a heading (2026-09-02).
       *
       * The end screen had no `h1`: the score was a `<p>`, and the first
       * heading on the page was an `h2` that only exists when the run had a
       * world. So the screen a run ends on had no name at all — heading
       * navigation, which is how a screen reader arrives anywhere, landed on
       * nothing — and the loudest thing on it announced as a bare number.
       *
       * The score IS the heading; this is what the heading says.
       */
      readonly scored: (n: number) => string;
      readonly newBest: string;
      readonly shortOfBest: (n: number) => string;
      readonly run: (n: number) => string;
      readonly try: (n: number) => string;
      /**
       * THE REASON TO COME BACK TOMORROW (2026-09-09).
       *
       * `dailyStreak` has been computed since Stage 4 and printed in exactly
       * one place: the front door's daily badge, which a player reads BEFORE
       * they play. The moment it does any work is the moment they finish —
       * and the ending said `TRY 3` and nothing else. **The word "tomorrow"
       * appeared in neither catalogue.**
       *
       * This game has no backend by ruling (D13): no push, no email, no store
       * listing. So the home-screen icon and this sentence are the entire
       * habit, which makes a computed-and-unprinted streak the cheapest
       * retention bug there is.
       *
       * Two sentences rather than one with a fork inside it: on day one there
       * is no streak to protect and the honest line is an invitation, not a
       * tally. `streak` is only spoken above 1 — see `Ending.dailyStreak`.
       */
      readonly streak: (days: number) => string;
      /** Day one, or a streak just broken: nothing to protect yet. */
      readonly comeBack: string;
      /** Replay today's board. The retry loop lives where the itch is. */
      readonly tryAgain: string;
      /**
       * On a daily's ending: KEEP today's board as one of this device's three
       * worlds and carry on exploring it.
       *
       * It used to open a fresh expedition into whichever world you came from,
       * which is what the words say only if you already know a daily is not one
       * of your worlds. Marc, 2026-09-05, on what the sentence had always meant
       * to him: *"i want to import this seed in one of my 3 worlds as a new
       * world that i'd like to explore further, with this first run in mind."*
       * So it opens the picker below instead, and the plain way back to a world
       * you already have is the main menu, which is where every other door home
       * lives.
       */
      readonly continueInWorld: string;
      /**
       * The picker's own heading: which of the three this board becomes.
       *
       * The one thing a player must not be surprised by here is what they are
       * about to spend: picking a world that has been played asks to ABANDON
       * it, in the words `newWorldArmed` already uses.
       */
      readonly importInto: string;
      /**
       * What travels and what does not — `meta/world.ts`'s `worldFromRun`, in
       * words.
       *
       * It named the ground alone until 2026-09-09, when the territories
       * started travelling too (Marc: *"make sure territories follow up in a
       * new world"*). A sentence listing what you keep is a sentence that has
       * to be re-read every time that list moves, which is why the list lives
       * in one function and this says the same three things it does.
       */
      readonly importKeeps: string;
      readonly relicsBanked: (n: number) => string;
      /**
       * THE FIRST FINISHED RUN, acknowledged (D23; `DECISIONS.md` D13,
       * 2026-09-29). Said once, on the ending of a device's first run in a
       * world, behind `ui.firstRun`. It names what the run OPENED — a world
       * that remembers, and a shop whose purchases carry — and no unlock, by
       * ruling: run one already opens those, and what was missing was saying so.
       */
      readonly firstRun: string;
      /** The tutorial a daily link sent the player to, over: said, and the way back. */
      readonly tutorialDone: string;
      readonly tutorialDoneNote: string;
      /**
       * The run's own shape, as the six facts Ashwake 1 fixed the grid at.
       *
       * Fixed so the screen does not change shape between a short run and a
       * long one. LUCK is deliberately not among them: the ending bonus has
       * already folded the unspent purse into the relics line, and this grid is
       * about the run's shape rather than its currency.
       */
      readonly placements: string;
      readonly popped: string;
      readonly biggestPop: string;
      /** "412 at 78%" — how big, and how far through the run it landed. */
      readonly biggestPopAt: (points: number, pct: number) => string;
      readonly destinations: string;
      readonly bounties: string;
      /** Nothing to report in a cell that is always present. */
      readonly none: string;
    };
    /**
     * BEGIN AT CAMP, and where the camp is — the fifth shrine's unlock
     * (2026-08-30).
     *
     * Deep ground you HOLD becomes ground you can START from, which is the
     * remembered world's one missing verb. It names the RING because that is
     * the whole of what a player is choosing: how far out the climb begins.
     * In the WORLDS panel rather than on the door, because it is a way INTO
     * this world and that panel is the list of those.
     */
    readonly camp: (ring: number) => string;
    /**
     * THE STAT ROW'S OWN WORDS (2026-09-02).
     *
     * They lived in `screens/Hud.tsx` behind `s.locale === 'fr-CA' ? … : …`,
     * four times — grepped, the ONLY locale branch on player-visible words
     * anywhere in this app. (`text/format.ts`'s three are formatting rules,
     * which is what that file is for.)
     *
     * D4's whole point is that a missing sentence is a TYPE ERROR: every word a
     * player reads is a field on this object, so a new language cannot compile
     * until it has said everything. A ternary on the locale is the opposite —
     * it makes a missing French label an `if` nobody wrote, and it is a shape
     * that spreads, because the next screen with two words in it has a
     * precedent to point at.
     *
     * `luck` is deliberately not here: it is one of the seven ideas the concept
     * registry names, and the row draws `s.lesson.luck.name` so the board, the
     * purse, the shop and the ending cannot call it four things.
     *
     * The words themselves do not move, so no English snapshot moves with them.
     */
    readonly stats: Readonly<Record<'tiles' | 'points' | 'map' | 'cost' | 'left', string>>;
    /**
     * THE FEATURE SWITCHES' OWN THREE WORDS (2026-09-02).
     *
     * `SETTINGS` rendered `'ON'`, `'OFF'` and `'NOT BUILT'` as English string
     * literals — **on the panel whose top row is the language picker**. A
     * player switching the game to French watched three English words stay put
     * on the screen that just took the instruction.
     *
     * `notBuilt` is the honest word for a flag with nothing behind it, and it
     * exists because `features.ts` argues that a registry of aspirational flags
     * is a to-do list that lies: the row is SHOWN rather than hidden, so it has
     * to say what it is.
     */
    readonly flag: Readonly<Record<'on' | 'off' | 'notBuilt', string>>;
    /** A perk being worn, and the button that puts one on. */
    readonly worn: string;
    readonly wear: string;
    /**
     * Take a perk OFF (2026-09-05, Marc: *"a way to equip/unequip"*).
     *
     * `worn` is a STATE — what the shop prints on the row you are wearing —
     * and it was doing duty as the label of a button that could not be
     * pressed, because the shop disabled the only worn row while one slot was
     * filled. So there was no way to wear NOTHING, which matters for the two
     * perks that take something as well as give it (ROOTBOUND punishes strayed
     * ground; the note on each says so). A verb, because it is now a verb.
     */
    readonly takeOff: string;
    /** An upgrade at the top of its ladder — a rung you can see the end of. */
    readonly maxed: string;
    /**
     * THE SHOP, SAID ALOUD (2026-09-02).
     *
     * Three labels for three things the shop showed and never named. A screen
     * reader takes a control's name from its content, and the shop's contents
     * are numbers: the buy button was called `12`, the balance line was called
     * `412`, and the perk heading was a level-two heading called `3/5`. Each is
     * legible beside the thing it belongs to and meaningless in a list of
     * controls, which is how a screen reader gives them.
     *
     * Sentences, so the catalogue decides how a quantity meets a noun and the
     * component never does (D4).
     */
    readonly buy: (name: string, price: number) => string;
    /**
     * The shop's other three buttons, said aloud (2026-12-26). `wear`,
     * `takeOff` and `maxed` are the faces, and a face alone is the same name on
     * every row. Each sentence keeps its face's words, so a player who speaks
     * to the screen can still say what they see.
     */
    readonly wearPerk: (name: string) => string;
    readonly takeOffPerk: (name: string) => string;
    readonly maxedUpgrade: (name: string) => string;
    /** The relic balance, as a sentence rather than a bare count. */
    readonly relicsHeld: (n: number) => string;
    /** How much of the perk pool this device has found. */
    readonly perksTally: (found: number, all: number) => string;
    readonly privacy: string;
    /**
     * The way to the third-party notices (2026-09-09).
     *
     * Ashwake serves two OFL typefaces and one MIT icon set, and both licences
     * require the notice to be distributed WITH the work. `/third-party.txt`
     * is that distribution; this is the only thing on any screen that says it
     * exists, and it sits under the privacy sentence because they answer the
     * same question — what is in this page that is not mine.
     *
     * A plain link and not a panel: it is a legal notice, it is read once by
     * almost nobody, and a screen for it would be a screen to maintain.
     */
    readonly notices: string;
    /**
     * The maker's backlink (2026-10-15), one plain line under the notices.
     * The brand name is not translated; the sentence around it is.
     */
    readonly builtBy: string;
    /**
     * What a tap on the board says when it cannot place.
     *
     * Ashwake 1 wrote all three straight into its tap handler in English. A
     * tap that cannot build used to be a silent no-op — "the worst answer a
     * game can give a deliberate action" — and these are the answers.
     */
    readonly handEmpty: string;
    readonly lensOn: (ground: string) => string;
    /** A placed tile HELD (2026-09-25): its ground is lit across the board. */
    readonly lensTile: (ground: string) => string;
    /** A placed tile TAPPED: how to light its ground. The line that makes the
     *  hold findable (Marc: "make it easily discoverable too"). */
    readonly holdHint: (ground: string) => string;
    readonly lensOff: string;
    /**
     * The lens's own way out, as a control (2026-09-01).
     *
     * Marc: *"a quick 'Lens off' button (see other repo)."* Ashwake 1 has
     * carried one since 2026-08-27, for his own reason then: *"sometimes its
     * hard with tiles in hand"*. The two gestures that let a lens go are a
     * second long-press on the card that lit it and a second tap on the fog,
     * and both ask you to remember which one you used. A button that is only
     * there while a lens is lit asks nothing.
     *
     * `lensClear` is the word on it, short enough for a floating control.
     * `lensClearLabel` is what a screen reader hears, which has room to name
     * the ground the lens is holding up.
     */
    readonly lensClear: string;
    readonly lensClearLabel: (ground: string) => string;
    /**
     * THE LENS PANEL — what the board is worth, per ground (2026-09-16; Marc,
     * 2026-09-10: "a lens button where we can see actual points of all board,
     * check per color"). `button` is the word on the corner control beside
     * LUCK; `buttonLabel` is what a screen reader hears it opens. `standing`
     * heads the sheet, `worth` prints the board's total and each row's figure
     * in the unit the points formula sums, `tiles` counts a ground's standing
     * tiles, `power` is what its own rule earned of that worth, `ripe` what is
     * cashable now (and `ripeNone` when nothing is), `foot` says what a row
     * does. Worth is a decimal — luck multiplies it — and prints with one
     * decimal through each catalogue's `d1`, exactly as the receipts print it.
     */
    /** The ✕ on a row's open hint (Marc, 2026-09-25: "add a small X to
     *  remove hint too"): its accessible name. */
    readonly hintClose: string;
    /** The ✕ on a pop's result line (Marc, 2026-09-25: "i also want the X on
     *  the pop result"): its accessible name. */
    readonly popClose: string;
    readonly lensPanel: {
      readonly buttonLabel: string;
      readonly standing: string;
      readonly worth: (n: number) => string;
      readonly tiles: (n: number) => string;
      readonly power: (n: number) => string;
      readonly ripe: (count: number, worth: number) => string;
      readonly ripeNone: string;
      readonly foot: string;
      /**
       * A HELD GROUND, IN DETAIL — a stat sheet (2026-09-24). Marc, first:
       * _"on lens color click, add the most detail you can, keep things
       * comprehensible"_; then, planning it: each stat an ICON, a LABEL and a
       * NUMBER, the icons in the ground's own colour, and the hints and the
       * pop's arithmetic _"on expand"_, the arithmetic _"as a table like the
       * 1st"_. `rows` are the labels, `hints` what each means, `sum` the
       * table's labels; the value formatters take numbers and decide nothing.
       * `share` is a whole percent; `best`'s points are null on a board that
       * hides them.
       */
      readonly rows: {
        readonly share: string;
        readonly perTile: string;
        readonly pockets: string;
        readonly best: string;
        readonly inHand: string;
      };
      readonly share: (pct: number) => string;
      readonly best: (count: number, points: number | null) => string;
      /** A held ground's two tabs (Marc, 2026-09-25: "put it in 2 tabs
       *  otherwise its too much height"), and the tablist's name. */
      readonly tabs: {
        readonly label: string;
        readonly ground: string;
        readonly price: string;
      };
      /**
       * WHAT EACH ROW MEANS, one line a tap reveals under it (Marc,
       * 2026-09-25: _"hints on each so we can learn more about the
       * calculation"_). They were a list in a fold until that morning; they are
       * the rows' own now, in the stat sheet and the price table alike.
       */
      readonly hints: {
        readonly share: string;
        readonly perTile: string;
        readonly pockets: string;
        readonly best: string;
        readonly inHand: string;
      };
      readonly sum: {
        readonly title: string;
        /** The table's title while nothing of the ground is ripe: the formula
         *  with its numbers unknown. */
        readonly none: string;
        /** A term the table cannot price yet. */
        readonly unknown: string;
        readonly worth: string;
        readonly size: (count: number) => string;
        /** The size row's label with no pocket to count. */
        readonly sizeAny: string;
        readonly distance: string;
        readonly placing: string;
        readonly jackpot: string;
        readonly bounty: string;
        /** The caravan's ask, answered (2026-09-29). */
        readonly caravan: string;
        /** The scaling every scoring pop is paid at — `pointsPerPop`. */
        readonly perPop: string;
        readonly points: string;
        /**
         * One per row, with the live tuning's numbers: `size` takes the bonus
         * per tile as a whole percent and the cap (0 for none); `distance` the
         * rings per step and the cap (0 for none); `placing` a whole percent;
         * `jackpot` the rate; `perPop` a whole percent.
         */
        readonly hints: {
          readonly worth: string;
          readonly size: (pct: number, cap: number) => string;
          readonly distance: (step: number, cap: number) => string;
          readonly placing: (pct: number) => string;
          readonly jackpot: (rate: number) => string;
          readonly bounty: string;
          readonly caravan: string;
          readonly perPop: (pct: number) => string;
          readonly points: string;
        };
      };
      readonly equals: (n: number) => string;
    };
    /** A new build is already downloaded; the tap is the reload. */
    readonly newVersion: string;
    /**
     * THE TWO NOTES ABOUT WHERE THIS GAME IS LIVING (2026-09-02).
     *
     * `install` is an invitation, in the quietest voice on the ending, and only
     * where the browser actually handed over a dialog to open — Ashwake 1's
     * launch audit found it printing directions to a menu while Chrome held the
     * real thing unopened, so words are the fallback and a button is the offer.
     *
     * `inApp` is the counterweight to the game's own distribution: a SHARE link
     * most often lands inside Instagram or TikTok, whose WebView storage is
     * partitioned and commonly wiped when the host app closes. The useful half
     * of the sentence is the instruction, not the diagnosis, so it says what to
     * do about it.
     */
    readonly install: string;
    /**
     * The way out of a frame (2026-10-15). marcportal.com embeds the game, and a
     * small inline preview is not the game: this opens the same page in its own
     * tab. Printed only on a front door that is framed (`shell/embedded.ts`).
     */
    readonly openFull: string;
    /**
     * HOW TO INSTALL BY HAND, on the platform with no dialog (2026-09-09).
     *
     * iOS never fires `beforeinstallprompt`, so `s.ui.install` — a BUTTON —
     * can never appear there, and until today no screen in the game mentioned
     * the home screen at all. With no backend by ruling (D13) the home-screen
     * icon is the only way back, so on iPhone the way back was unreachable and
     * unmentioned.
     *
     * It names Safari's two taps exactly, which is why the sniff behind it
     * excludes Chrome and Firefox on iOS: a sentence pointing at the wrong
     * menu is worse than no sentence. The icons are spelled in WORDS rather
     * than drawn, because the share glyph belongs to iOS and is not in this
     * game's registry (D10: a symbol invented in one place).
     */
    readonly handInstall: string;
    /**
     * THAT A WORLD LIVES IN ONE PLACE (2026-09-09).
     *
     * BACK UP has worked since Stage 4 and sits three taps deep behind
     * SETTINGS ▸ DEVICE. The only proactive storage warning fires inside an
     * in-app browser, so an ordinary player with a world worth keeping was
     * never told it could be lost — and losing it is the one failure nobody
     * comes back from.
     *
     * Said once, and only once there is something to lose.
     */
    readonly backUpNote: string;
    readonly inApp: string;
    /*
     * There was a `dismiss` here — 'Not now' / 'Pas maintenant' — cut
     * 2026-09-10 when `pnpm sweep` found it read by nothing. Both notices it
     * was written for make the SENTENCE the button: the update line and the
     * in-app warning are each one `<button>` wearing the whole warning, and
     * the toast's dismissal is a tap on the paragraph plus Escape. Nothing in
     * this game offers a decline beside a notice, so there was no caller to be
     * missing — the `Confirming.holdMs` distinction, landing the other way.
     */
    /** Hand this run to somebody. The game's only distribution mechanism. */
    readonly share: string;
    /** No share sheet here, so it went to the clipboard instead. */
    readonly copied: string;
    /**
     * Neither worked (2026-09-02).
     *
     * `share()` has returned `'failed'` since it was written — no share sheet
     * AND no clipboard, which is an in-app browser with permissions locked
     * down, the exact place a shared link most often lands — and the end
     * screen mapped it to `null`, which is the same thing it shows for a tap
     * that has not happened yet. So the one distribution mechanism this game
     * has could fail in total silence, on the screen it exists on.
     */
    readonly shareFailed: string;
    /**
     * The failure panel and SETTINGS ▸ LAST ERROR.
     *
     * Ashwake 1 wrote every one of these straight into `failure.ts` in
     * English, on the one screen a French player is most likely to be
     * frightened by. They are sentences a player reads, so they live here
     * (D4) — and the panel keeps a bare-English fallback of its own for the
     * case where the catalogue itself is what failed to load.
     */
    readonly crash: {
      readonly broke: string;
      readonly noWebgl: string;
      /**
       * The board had a context and the device took it back for good
       * (`PASS.md` P8.3). Its own sentence rather than `broke`, because
       * nothing broke: the run is intact, the shell is live, and the one thing
       * that cannot be true again on this page is the picture.
       */
      readonly boardLost: string;
      readonly seen: (n: number) => string;
      readonly continue: string;
      readonly reload: string;
      readonly send: string;
      readonly sending: string;
      readonly sent: string;
      readonly sendFailed: string;
      readonly copy: string;
      readonly selectAbove: string;
      readonly lastError: string;
      readonly noError: string;
    };
  };

  /**
   * Where a run's points came from, named (D4).
   *
   * Ashwake 1 wrote these words straight into its end screen in English,
   * which is exactly the mistake this block exists to make impossible: the
   * engine counts, the catalogue names, and a language missing one of these is
   * a type error rather than an English word on a French screen.
   *
   * There was a `heading` here — 'WHERE THE POINTS CAME FROM' — cut 2026-09-10
   * when `pnpm sweep` found it read by nothing. It never had a screen: the
   * fold's own summary is DETAILS in both bodies, those five words were a
   * COMMENT in Ashwake 1's `game.ts`, and the three `Bars` below carry their
   * own headings. A sentence written for a title no screen ever had.
   */
  readonly payout: {
    readonly byColour: string;
    readonly byRarity: string;
    readonly bySource: string;
    readonly rarity: Readonly<Record<Rarity, string>>;
    readonly source: Readonly<Record<PointSource, string>>;
    /** Points paid for claiming sites outright, which no pop split contains. */
    readonly sites: string;
    /** The shape of the run's harvests, over the run. */
    readonly arc: string;
    /**
     * THE SCORE, IN THE THREE TERMS THE ENGINE ADDS IT UP IN (2026-09-02).
     *
     * The breakdown above answers "off which tiles"; it cannot answer "why is
     * the total bigger than the tiles". `endingBonus` pays two things once, at
     * the moment a run stops — reach, and claims — and neither had ever
     * appeared on a screen, so three honest columns summed to a number the
     * player could see was wrong and could not find.
     *
     * SITES is its own row rather than part of POPS: a ★ is paid outright the
     * moment it is claimed, and folding it into pops made one word name two
     * unlike things. Ashwake 1 split them the day its own breakdown could not
     * explain the row above it.
     */
    readonly pops: string;
    readonly reachBonus: (reach: number, per: number) => string;
    readonly claimBonus: (claims: number, per: number) => string;
    readonly total: string;
  };
};
