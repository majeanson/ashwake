import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@content/locale';
import { defaultFeatures } from '@meta/features';
import { stringsFor } from '@text/index';
import { resolveTheme } from '@theme/index';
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
