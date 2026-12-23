import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@content/locale';
import { newWorld } from '@meta/world';
import { stringsFor } from '@text/index';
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
