import { useEffect, useRef, useState, type RefObject } from 'react';

/** How long an armed control waits before going quiet again. */
const HOLD_MS = 4000;

/**
 * THE HALF OF THE TWO-TAP ARM THAT GOES QUIET (2026-12-27).
 *
 * Disarm on a timer, and on any touch outside the armed control: reaching for
 * something else is a change of mind, and an armed button left sitting is a
 * trap for the next tap.
 *
 * It was inside `Confirming`, and the end screen's KEEP THIS BOARD picker — a
 * list where at most ONE row is armed, which `Confirming` cannot say — was a
 * copy without it: a row armed once stayed armed until something took a world.
 *
 * `armed` is which control is armed, or null. Put `control` on that one.
 */
export function useArmed<T>(
  holdMs: number = HOLD_MS,
): readonly [
  armed: T | null,
  arm: (which: T | null) => void,
  control: RefObject<HTMLButtonElement | null>,
] {
  const [armed, setArmed] = useState<T | null>(null);
  const control = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (armed === null) return;
    const timer = setTimeout(() => setArmed(null), holdMs);
    const away = (event: PointerEvent): void => {
      if (!(event.target instanceof Node) || !control.current?.contains(event.target)) {
        setArmed(null);
      }
    };
    document.addEventListener('pointerdown', away);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', away);
    };
  }, [armed, holdMs]);

  return [armed, setArmed, control];
}
