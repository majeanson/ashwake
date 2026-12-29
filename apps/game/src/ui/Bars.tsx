import type { Locale } from '@content/locale';
import { fmtInt } from '@text/index';
import type { IconName } from '@theme/icons';
import { Icon } from './Icon';
/**
 * Label, bar, number — a breakdown you can read at a glance (Stage 4,
 * 2026-08-29).
 *
 * Ashwake 1 printed its points distribution as three columns of bare numbers,
 * and the thing a player actually wants from it — *which of these was big* —
 * took arithmetic to see. A bar answers that before it is read.
 *
 * The bar is proportional to the LARGEST row rather than to the total, because
 * the question is which source beat the others; scaled to the total, six of
 * seven rows are slivers and the chart says nothing. Rows worth nothing still
 * appear, so the shape of the list never jumps between two runs.
 *
 * Colour is a caller's choice and always a CSS variable, never a literal — a
 * chart drawn in colours the board does not use is an illustration of the game
 * instead of the game.
 */

type Bar = {
  readonly label: string;
  /** A mark drawn INSTEAD of the label, where the row already has one in the
   *  game's vocabulary. `label` stays as the accessible name and the key. */
  readonly icon?: IconName | undefined;
  /** Always whole: the engine settles every split to whole points. */
  readonly value: number;
  /** A CSS colour, normally `var(--tile-green)` and friends. Defaults to ink. */
  readonly paint?: string | undefined;
};

export function Bars({
  rows,
  heading,
  locale,
}: {
  readonly rows: readonly Bar[];
  readonly heading?: string;
  readonly locale: Locale;
}) {
  const top = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="bars">
      {heading !== undefined && <h3 className="fact-label">{heading}</h3>}
      {rows.map((row) => (
        <div key={row.label} className="bar-row">
          <span className="fact-label bar-name">
            {row.icon === undefined ? row.label : <Icon name={row.icon} title={row.label} />}
          </span>
          <span className="bar-track">
            {/* Presentational: the number beside it is what a screen reader
                reads, so the bar itself is not announced twice. */}
            <span
              className="bar-fill"
              aria-hidden="true"
              style={{
                width: `${(row.value / top) * 100}%`,
                ...(row.paint === undefined ? {} : { background: row.paint }),
              }}
            />
          </span>
          <span className="fact-value bar-value">{fmtInt(row.value, locale)}</span>
        </div>
      ))}
    </div>
  );
}
