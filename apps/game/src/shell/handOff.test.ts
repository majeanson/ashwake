import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handOff } from './share';

/**
 * WHICH DOOR A BACKUP LEFT BY, or that it did not leave (2026-12-26).
 *
 * A closed share sheet used to answer `shared`, and the device screen printed
 * that a backup had been handed over when there was none.
 */

const NAME = 'ashwake-backup-2026-12-26.json';
const TEXT = '{"worlds":[]}';

const writeText = vi.fn<(text: string) => Promise<void>>();
const createObjectURL = vi.fn<(blob: Blob) => string>();
/** Each link clicked, as the file name it would save and where it points. */
let clicked: { name: string; href: string }[] = [];

/** This device's sheet: whether it takes files, and what opening it does. */
const sheet = (takesFiles: boolean, open: () => Promise<void>) => {
  const share = vi.fn<(data: ShareData) => Promise<void>>(open);
  vi.stubGlobal('navigator', { canShare: () => takesFiles, share, clipboard: { writeText } });
  return share;
};

/** A named Error, as a browser's DOMException is; jsdom's own is not one here. */
const refusal = (name: string) => () => Promise.reject(Object.assign(new Error('no'), { name }));

beforeEach(() => {
  // The revoke is ten seconds out, and must not outlive the stub it calls.
  vi.useFakeTimers();
  clicked = [];
  writeText.mockReset().mockResolvedValue(undefined);
  createObjectURL.mockReset().mockReturnValue('blob:backup');
  // jsdom has no object URLs, and a real click would try to navigate.
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push({ name: this.download, href: this.href });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const expectDownloadOnly = () => {
  expect(clicked).toEqual([{ name: NAME, href: 'blob:backup' }]);
  expect(writeText).not.toHaveBeenCalled();
};

const expectNoOtherDoor = () => {
  expect(createObjectURL).not.toHaveBeenCalled();
  expect(clicked).toEqual([]);
  expect(writeText).not.toHaveBeenCalled();
};

describe('handing a backup off', () => {
  it('is shared when the sheet takes the file', async () => {
    const share = sheet(true, () => Promise.resolve());
    expect(await handOff(NAME, TEXT)).toBe('shared');
    const file = share.mock.calls[0]![0].files![0]!;
    expect(file.name).toBe(NAME);
    expect(file.size).toBe(TEXT.length);
    expectNoOtherDoor();
  });

  it('is cancelled when the player closes the sheet, and tries no other door', async () => {
    const share = sheet(true, refusal('AbortError'));
    expect(await handOff(NAME, TEXT)).toBe('cancelled');
    expect(share).toHaveBeenCalledOnce();
    expectNoOtherDoor();
  });

  it('is downloaded when the sheet refuses for any other reason', async () => {
    const share = sheet(true, refusal('NotAllowedError'));
    expect(await handOff(NAME, TEXT)).toBe('downloaded');
    expect(share).toHaveBeenCalledOnce();
    expectDownloadOnly();
  });

  it('is downloaded when the sheet takes no files', async () => {
    const share = sheet(false, () => Promise.resolve());
    expect(await handOff(NAME, TEXT)).toBe('downloaded');
    expect(share).not.toHaveBeenCalled();
    expectDownloadOnly();
  });

  it('is downloaded when there is no sheet at all', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await handOff(NAME, TEXT)).toBe('downloaded');
    expectDownloadOnly();
  });
});
