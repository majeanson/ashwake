import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES, pickLocale } from '@content/locale';
import { EMPTY_PROGRESS } from '@meta/progress';
import { newWorld } from '@meta/world';
import { NNBSP, stringsFor } from '@text/index';
import { resolveTheme } from '@theme/index';
import { createSession } from '../shell/store';
import { walk } from '../shell/walk';
import { EndScreen } from './EndScreen';

/**
 * THE TUTORIAL A DAILY LINK SENT THE PLAYER TO (2026-10-19, Marc: _"a button
 * to go back to the daily and a clear indication that the tutorial is done, no
 * relics screen at all"_; _"relics will belong in WORLD mode only"_).
 */

const s = stringsFor(pickLocale(['en']));
const theme = resolveTheme(null);

const ending = (learned?: { day: string; onBack: () => void }) => {
  const session = createSession({ seed: 7, theme, strings: s });
  walk(session, 12);
  const hud = { ...session.get().hud, relics: 5 };
  return render(
    <EndScreen
      hud={hud}
      harvests={[]}
      s={s}
      theme={theme}
      progress={EMPTY_PROGRESS}
      onNewRun={() => {}}
      onTerm={() => {}}
      onProgress={() => {}}
      onMore={() => {}}
      onShare={() => Promise.resolve('copied')}
      goals={[]}
      onWalk={() => {}}
      world={newWorld(7)}
      onMainMenu={() => {}}
      tour
      learned={learned}
    />,
  );
};

describe('the tutorial a daily link sent the player to', () => {
  it('says it is done, offers that daily first, and shows nothing of relics', () => {
    const onBack = vi.fn();
    const { container } = ending({ day: 'OCT 19', onBack });
    expect(screen.getByText(s.ui.ending.tutorialDone)).toBeInTheDocument();
    const back = container.querySelector('[data-action="back-to-daily"]')!;
    expect(back.textContent).toBe(s.ui.beginDaily('OCT 19'));
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledOnce();
    // NEW RUN stays, as the quieter second door.
    expect(container.querySelector('[data-action="new-run"]')?.className).toBe('door-daily');
    expect(container.querySelector('[data-hud="banked"]')).toBeNull();
    expect(container.querySelector('[data-end="shop"]')).toBeNull();
    expect(container.querySelector('[data-end-cue]')).toBeNull();
  });

  it('is an ordinary first ending otherwise, relics and shop included', () => {
    const { container } = ending();
    expect(screen.queryByText(s.ui.ending.tutorialDone)).toBeNull();
    expect(container.querySelector('[data-action="back-to-daily"]')).toBeNull();
    expect(container.querySelector('[data-hud="banked"]')).not.toBeNull();
    expect(container.querySelector('[data-end="shop"]')).not.toBeNull();
  });
});

/**
 * THE SCORE FOR THE EYE IS WRITTEN LIKE THE SCORE FOR THE EAR (2026-12-28): the
 * digits read `16900` beside a hidden heading that said « 16 900 points ».
 */
describe.each(LOCALES)('a large number on the end screen, in %s', (locale) => {
  const words = stringsFor(locale);
  const show = (points: number) => {
    const session = createSession({ seed: 7, theme, strings: words });
    walk(session, 12);
    const { container } = render(
      <EndScreen
        hud={{ ...session.get().hud, points, placements: points }}
        harvests={[]}
        s={words}
        theme={theme}
        progress={EMPTY_PROGRESS}
        onNewRun={() => {}}
        onTerm={() => {}}
        onProgress={() => {}}
        onMore={() => {}}
        onShare={() => Promise.resolve('copied')}
        goals={[]}
        onWalk={() => {}}
        onMainMenu={() => {}}
      />,
    );
    return [
      container.querySelector('.end-score [aria-hidden="true"]')?.textContent,
      // PLACEMENTS, the grid's second cell.
      container.querySelectorAll('.facts .fact-value')[1]?.textContent,
    ];
  };

  it('groups from five digits in French and never in English', () => {
    const written = locale === 'en' ? '16900' : `16${NNBSP}900`;
    expect(show(16900)).toEqual([written, written]);
  });

  it('leaves four digits closed', () => {
    expect(show(1204)).toEqual(['1204', '1204']);
  });
});

/** 20 to 39 unspent luck and no claim pays exactly one (`endingPayout`). */
describe('a run that pays one relic', () => {
  it('says so in the singular, in French', () => {
    const words = stringsFor('fr-CA');
    const session = createSession({ seed: 7, theme, strings: words });
    walk(session, 12);
    const { container } = render(
      <EndScreen
        hud={{ ...session.get().hud, relics: 1 }}
        harvests={[]}
        s={words}
        theme={theme}
        progress={EMPTY_PROGRESS}
        onNewRun={() => {}}
        onTerm={() => {}}
        onProgress={() => {}}
        onMore={() => {}}
        onShare={() => Promise.resolve('copied')}
        goals={[]}
        onWalk={() => {}}
        world={newWorld(7)}
        onMainMenu={() => {}}
      />,
    );
    expect(container.querySelector('[data-hud="banked"]')?.textContent?.trim()).toBe(
      '1 relique mise de côté',
    );
  });
});

/**
 * AN ARMED ROW DOES NOT STAY ARMED (2026-12-27). The KEEP THIS BOARD picker
 * asks twice before it takes a played world, and it was a copy of `Confirming`
 * without the half that goes quiet: one tap, any time later, abandoned a world.
 */
describe('the KEEP THIS BOARD picker', () => {
  /** `Confirming`'s hold, spelled out: a test that imported it could not see it move. */
  const HOLD = 4000;
  const played = { ...newWorld(7), runs: 3, bestPoints: 40, farthestReach: 9 };

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const wait = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  const open = () => {
    const onImport = vi.fn();
    const session = createSession({ seed: 7, theme, strings: s });
    walk(session, 12);
    const { container } = render(
      <EndScreen
        hud={session.get().hud}
        harvests={[]}
        s={s}
        theme={theme}
        progress={EMPTY_PROGRESS}
        onNewRun={() => {}}
        onTerm={() => {}}
        onProgress={() => {}}
        onMore={() => {}}
        onShare={() => Promise.resolve('shared')}
        goals={[]}
        onWalk={() => {}}
        onMainMenu={() => {}}
        daily={{ try: 1, streak: 1, onRetry: () => {} }}
        importDaily={{ worlds: { 1: played, 2: played, 3: null }, onImport }}
      />,
    );
    const find = (selector: string) => container.querySelector<HTMLElement>(selector);
    /** A finger: the pointer lands, then the click follows it. */
    const tap = (selector: string) => {
      fireEvent.pointerDown(find(selector)!);
      fireEvent.click(find(selector)!);
    };
    const row = (slot: number) => find(`[data-slot="${slot}"]`)!;
    tap('[data-action="import-daily"]');
    return { onImport, find, tap, row };
  };

  it('arms a played world on one tap, and takes it on a quick second', () => {
    const { onImport, tap, row } = open();
    tap('[data-slot="1"]');
    expect(onImport).not.toHaveBeenCalled();
    expect(row(1)).toHaveClass('armed');
    expect(row(1).textContent).toBe(s.ui.newWorldArmed(1));

    wait(HOLD - 1);
    tap('[data-slot="1"]');
    expect(onImport).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('goes quiet after the hold, so a late tap only arms again', () => {
    const { onImport, tap, row } = open();
    tap('[data-slot="1"]');
    wait(HOLD);
    expect(row(1)).not.toHaveClass('armed');

    tap('[data-slot="1"]');
    expect(onImport).not.toHaveBeenCalled();
    expect(row(1)).toHaveClass('armed');
  });

  it('goes quiet when the hand goes somewhere else', () => {
    const { onImport, tap, row } = open();
    tap('[data-slot="1"]');
    tap('[data-action="share"]');
    expect(row(1)).not.toHaveClass('armed');

    tap('[data-slot="1"]');
    expect(onImport).not.toHaveBeenCalled();
  });

  it('moves the arm to another played world, with a whole hold of its own', () => {
    const { onImport, tap, row } = open();
    tap('[data-slot="1"]');
    wait(HOLD - 1);
    // A click with no pointer before it: a keyboard's.
    fireEvent.click(row(2));
    expect(row(1)).not.toHaveClass('armed');
    expect(row(2)).toHaveClass('armed');

    wait(HOLD - 1);
    expect(row(2)).toHaveClass('armed');
    tap('[data-slot="2"]');
    expect(onImport).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('takes an empty world on one tap', () => {
    const { onImport, tap } = open();
    tap('[data-slot="3"]');
    expect(onImport).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('closes without choosing: disarmed, and focus never on the body', () => {
    const { onImport, find, row } = open();
    expect(document.activeElement?.textContent).toBe(s.ui.ending.importInto);

    fireEvent.click(row(1));
    expect(find('[data-action="import-back"]')?.textContent).toBe(s.ui.back);
    // A keyboard's click again, so closing is what disarms and not the pointer.
    fireEvent.click(find('[data-action="import-back"]')!);
    expect(find('[data-slot]')).toBeNull();
    expect(find('[data-action="import-daily"]')).toHaveFocus();

    fireEvent.click(find('[data-action="import-daily"]')!);
    expect(row(1)).not.toHaveClass('armed');
    expect(onImport).not.toHaveBeenCalled();
  });
});
