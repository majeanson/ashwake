import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@content/locale';
import { defaultFeatures } from '@meta/features';
import { stringsFor } from '@text/index';
import { resolveTheme } from '@theme/index';
import { writeLastError } from '../shell/storage';
import { DialogStack } from '../ui/dialog';
import { Settings } from './Settings';

/**
 * THE SHARPNESS DIAL SAYS ITS NUMBER IN THE LANGUAGE (2026-12-30). It printed
 * `1.50×` on a French screen, and a screen reader heard the bare `1.5`.
 */
describe.each(LOCALES)('SHARPNESS in %s', (locale) => {
  const s = stringsFor(locale);
  const noop = () => {};

  it.each([
    [1.5, '1.50×', '1,50×'],
    [3, '3.00×', '3,00×'],
  ])('writes and says %d the same way', (renderScale, en, fr) => {
    const { container } = render(
      <DialogStack>
        <Settings
          theme={resolveTheme(null)}
          s={s}
          stored="settlement"
          features={defaultFeatures()}
          onBack={noop}
          onTheme={noop}
          onLocale={noop}
          onFeature={noop}
          onReplayTutorial={noop}
          renderScale={renderScale}
          maxRenderScale={3}
          onRenderScale={noop}
          onDevice={noop}
        />
      </DialogStack>,
    );
    const written = locale === 'en' ? en : fr;
    expect(container.querySelector('.sharpness-value')?.textContent).toBe(written);
    // Folded under ADVANCED, so the role is asked for hidden.
    expect(
      screen.getByRole('slider', { name: s.ui.sharpness.label, hidden: true }),
    ).toHaveAttribute('aria-valuetext', written);
  });
});

/**
 * LAST ERROR IS DATED BY THE PLAYER'S DAY (2026-12-31). It printed the UTC one,
 * which in Montréal is tomorrow from 19:00 in winter. The zone is set for real:
 * on a runner in UTC the two days agree and the fault hides.
 */
describe.each(LOCALES)('LAST ERROR in %s', (locale) => {
  const s = stringsFor(locale);
  const noop = () => {};

  beforeEach(() => {
    vi.stubEnv('TZ', 'America/Toronto');
    expect(new Date('2026-12-31T01:30:00Z').getTimezoneOffset(), 'the zone was not set').toBe(300);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it.each([
    ['2026-12-31T01:30:00.000Z', `abc1234 · 2026-12-30 · ${s.ui.crash.seen(2)}`],
    ['', `abc1234 · ${s.ui.crash.seen(2)}`],
    ['yesterday-ish', `abc1234 · ${s.ui.crash.seen(2)}`],
  ])('dates %j', (at, line) => {
    writeLastError({ text: 'boom', sha: 'abc1234', at, count: 2 });
    const { container } = render(
      <DialogStack>
        <Settings
          theme={resolveTheme(null)}
          s={s}
          stored="settlement"
          features={defaultFeatures()}
          onBack={noop}
          onTheme={noop}
          onLocale={noop}
          onFeature={noop}
          onReplayTutorial={noop}
          renderScale={1}
          maxRenderScale={3}
          onRenderScale={noop}
          onDevice={noop}
        />
      </DialogStack>,
    );
    expect(container.querySelector('.crash-detail')?.previousElementSibling?.textContent).toBe(
      line,
    );
  });
});
