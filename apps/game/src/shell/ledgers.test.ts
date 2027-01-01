import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ONLY_WORLD } from '@meta/records';
import type { TimelineEntry } from '@meta/timeline';
import { isVirgin, useLedgers } from './ledgers';
import { writeDailyBook } from './storage';

/** What MENU asks before it shows SHOP and HALL OF FAME (2027-01-01). */
describe('a device that has never finished a run', () => {
  const NEW = { timeline: [], records: {}, dailyTries: 0 };
  const shelf = (runs: number) => ({
    [ONLY_WORLD]: {
      runs,
      bestPoints: 0,
      tilesHarvests: 0,
      pointsHarvests: 0,
      arcSum: 0,
      arcRuns: 0,
    },
  });
  const shared: TimelineEntry = { at: 1, kind: 'shared', seed: 7, score: 0, reach: 1, arc: '' };

  it('is a new phone', () => {
    expect(isVirgin(NEW, 0)).toBe(true);
    expect(isVirgin({ ...NEW, records: shelf(0) }, 0)).toBe(true);
  });

  it('is not one whose diary was cleared and whose relics are spent', () => {
    expect(isVirgin({ ...NEW, records: shelf(41) }, 0)).toBe(false);
  });

  it('is not one that only ever played dailies, its diary cleared', () => {
    expect(isVirgin({ ...NEW, dailyTries: 1 }, 0)).toBe(false);
  });

  it('is not one with a diary row, or with relics', () => {
    expect(isVirgin({ ...NEW, timeline: [shared] }, 0)).toBe(false);
    expect(isVirgin(NEW, 1)).toBe(false);
  });
});

describe('the ledgers hook', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('counts a daily the moment its book is written', () => {
    const { result } = renderHook(() => useLedgers('still'));
    expect(result.current.dailyTries).toBe(0);
    act(() =>
      writeDailyBook({
        '2026-12-19': { best: 900, tries: 2 },
        '2026-12-20': { best: 1334, tries: 3 },
      }),
    );
    expect(result.current.dailyTries).toBe(5);
  });
});
