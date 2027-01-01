import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@content/locale';
import { buildBackup, decodeBackup, describeBackup, encodeBackup, type Backup } from '@meta/backup';
import { stringsFor } from '@text/index';
import { localDayOf } from '../shell/storage';
import { DialogStack } from '../ui/dialog';
import { Device } from './Device';

/**
 * WHAT THE DEVICE SCREEN SAYS ABOUT A BACKUP (2026-12-26).
 *
 * RESET ALL is two rows below BACK UP, so "handed to the share sheet" over a
 * sheet the player closed is a sentence that can cost three worlds.
 */

afterEach(() => {
  Reflect.deleteProperty(navigator, 'canShare');
  Reflect.deleteProperty(navigator, 'share');
});

describe.each(LOCALES)('BACK UP in %s', (locale) => {
  const s = stringsFor(locale);

  const device = () => {
    const user = userEvent.setup();
    const share = vi.fn<(data: ShareData) => Promise<void>>();
    // Added to the real navigator, which user-event reads too.
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    render(
      <DialogStack>
        <Device s={s} onBack={() => {}} onReset={() => {}} onRestore={() => {}} />
      </DialogStack>,
    );
    const backUp = () => user.click(screen.getByRole('button', { name: s.ui.backUp }));
    return { share, backUp };
  };
  // A named Error, as a browser's DOMException is; jsdom's own is not one here.
  const closed = () => Object.assign(new Error('closed'), { name: 'AbortError' });

  it('says so when the sheet took it', async () => {
    const { share, backUp } = device();
    share.mockResolvedValue(undefined);
    await backUp();
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(s.backup.saved('shared')),
    );
  });

  it('says nothing when the sheet was closed', async () => {
    const { share, backUp } = device();
    share.mockRejectedValue(closed());
    await backUp();
    expect(share).toHaveBeenCalledOnce();
    // A turn past the rejection, so an answer on its way has landed.
    await new Promise((done) => setTimeout(done, 0));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('takes back an earlier "saved" when the next sheet is closed', async () => {
    const { share, backUp } = device();
    share.mockResolvedValueOnce(undefined).mockRejectedValueOnce(closed());
    await backUp();
    await waitFor(() => expect(screen.getByRole('status')).not.toBeEmptyDOMElement());
    await backUp();
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement());
    expect(share).toHaveBeenCalledTimes(2);
  });
});

/**
 * RESTORE TAKES THE FILE BACK UP MADE (2026-12-28).
 *
 * BACK UP hands over a file and RESTORE read only a paste box. Choosing a file
 * fills what the paste fills, and the two taps still do the replacing.
 */
describe.each(LOCALES)('RESTORE from a file in %s', (locale) => {
  const s = stringsFor(locale);

  const mine = (relics: number): string =>
    encodeBackup(
      buildBackup(
        { 'ashwake.world.1.v1': '{}', 'ashwake.progress.v1': JSON.stringify({ relics }) },
        { sha: 'abc', at: '2026-12-20T00:00:00.000Z' },
      ),
    );
  const V1 = JSON.stringify({
    format: 1,
    sha: 'old',
    at: '2026-08-01T00:00:00.000Z',
    keys: { 'tiles.world.s1.v1': '{}', 'tiles.progress.v1': JSON.stringify({ relics: 7 }) },
  });
  const file = (text: string) => new File([text], 'ashwake-backup-2026-12-20.json');
  const line = (text: string) => {
    const backup = decodeBackup(text)!;
    return describeBackup(backup, localDayOf(backup.at), s);
  };

  const device = () => {
    const user = userEvent.setup();
    const onRestore = vi.fn<(backup: Backup) => void>();
    const { container } = render(
      <DialogStack>
        <Device s={s} onBack={() => {}} onReset={() => {}} onRestore={onRestore} />
      </DialogStack>,
    );
    const input = () => container.querySelector<HTMLInputElement>('input[type="file"]')!;
    return {
      user,
      onRestore,
      input,
      box: () => screen.getByRole('textbox'),
      choose: (chosen: File) => user.upload(input(), chosen),
      says: (text: string) =>
        waitFor(() => expect(screen.getByRole('status').textContent).toBe(text)),
      // The first tap arms, and the button then SAYS the consequence.
      arm: () => user.click(screen.getByRole('button', { name: s.ui.restore })),
      confirm: () =>
        user.click(
          screen.getByRole('button', { name: (name) => name.startsWith(s.ui.restoreArmed) }),
        ),
    };
  };

  it('opens the picker from a named button, by keyboard', async () => {
    const { user, input } = device();
    const button = screen.getByRole('button', { name: s.backup.chooseFile });
    const opened = vi.spyOn(input(), 'click');
    button.focus();
    await user.keyboard('{Enter}');
    expect(opened).toHaveBeenCalledOnce();
  });

  it('describes a good file, and restores it only on the second tap', async () => {
    const { choose, says, box, arm, confirm, onRestore, input } = device();
    await choose(file(mine(412)));
    await says(line(mine(412)));
    expect(box()).toHaveValue('');
    expect(input().value, 'the same file could not be chosen again').toBe('');
    await arm();
    expect(onRestore).not.toHaveBeenCalled();
    await confirm();
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(decodeBackup(mine(412)));
  });

  it('says when the file came from Ashwake 1', async () => {
    const { choose, says } = device();
    await choose(file(V1));
    await says(`${line(V1)} · ${s.backup.fromV1}`);
  });

  it('refuses a wrong file in words about a file', async () => {
    const { choose, says, arm, confirm, onRestore } = device();
    await choose(file('not json'));
    await says(s.backup.refusedFile);
    await arm();
    await confirm();
    await says(s.backup.refusedFile);
    expect(onRestore).not.toHaveBeenCalled();
  });

  it('forgets a good file when the next is wrong, or cannot be read', async () => {
    const { choose, says, arm, confirm, onRestore } = device();
    const unreadable = file('');
    unreadable.text = () => Promise.reject(new Error('gone'));
    for (const bad of [file('{}'), unreadable]) {
      await choose(file(mine(412)));
      await says(line(mine(412)));
      await choose(bad);
      await says(s.backup.refusedFile);
      await arm();
      await confirm();
    }
    expect(onRestore).not.toHaveBeenCalled();
  });

  it('uses the paste when it came after the file', async () => {
    const { user, choose, says, box, arm, confirm, onRestore } = device();
    await choose(file(mine(412)));
    await says(line(mine(412)));
    await user.click(box());
    await user.paste(mine(9));
    await says(line(mine(9)));
    await arm();
    await confirm();
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(decodeBackup(mine(9)));
  });

  it('uses the file when it came after the paste, and empties the box', async () => {
    const { user, choose, says, box, arm, confirm, onRestore } = device();
    await user.click(box());
    await user.paste(mine(9));
    await choose(file(mine(412)));
    await says(line(mine(412)));
    expect(box()).toHaveValue('');
    await arm();
    await confirm();
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(decodeBackup(mine(412)));
  });

  it('keeps the last of two files, whichever is read first', async () => {
    const { choose, says } = device();
    let land: (text: string) => void = () => {};
    const read = new Promise<string>((done) => {
      land = done;
    });
    const slow = file('');
    slow.text = () => read;
    await choose(slow);
    await choose(file(mine(412)));
    await says(line(mine(412)));
    await act(async () => {
      land(mine(9));
      await read;
    });
    await says(line(mine(412)));
  });

  it('changes nothing when the picker is cancelled', async () => {
    const { choose, says, input } = device();
    await choose(file(mine(412)));
    await says(line(mine(412)));
    fireEvent.change(input(), { target: { files: [] } });
    await says(line(mine(412)));
  });
});

/**
 * A BACKUP IS DATED BY THE PLAYER'S DAY (2026-12-31).
 *
 * The file and the summary took the first ten letters of a UTC instant, so a
 * backup made in Montréal at 20:30 on the 30th was dated the 31st. The zone is
 * set for real: on a runner in UTC the two days agree and the fault hides.
 */
describe.each(LOCALES)('the day of a backup in %s', (locale) => {
  const s = stringsFor(locale);
  const LATE = '2026-12-31T01:30:00.000Z';

  beforeEach(() => {
    vi.stubEnv('TZ', 'America/Toronto');
    // The clock alone: user-event still waits on real timers.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(LATE) });
    expect(new Date().getTimezoneOffset(), 'the zone was not set').toBe(300);
    // Something to back up, or the file holds nothing of ours.
    localStorage.setItem('ashwake.world.1.v1', '{}');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  const device = () => {
    const user = userEvent.setup();
    const { container } = render(
      <DialogStack>
        <Device s={s} onBack={() => {}} onReset={() => {}} onRestore={() => {}} />
      </DialogStack>,
    );
    return { user, input: container.querySelector<HTMLInputElement>('input[type="file"]')! };
  };
  const made = (at: string): string =>
    encodeBackup(buildBackup({ 'ashwake.world.1.v1': '{}' }, { sha: 'abc', at }));

  it('names the file by it, and keeps the instant inside', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    const { user } = device();
    await user.click(screen.getByRole('button', { name: s.ui.backUp }));
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    const file = share.mock.calls[0]![0].files![0]!;
    expect(file.name).toBe('ashwake-backup-2026-12-30.json');
    expect(decodeBackup(await file.text())?.at).toBe(LATE);
  });

  it('says it for a chosen file and on the armed button', async () => {
    const { user, input } = device();
    await user.upload(input, new File([made(LATE)], 'backup.json'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2026-12-30'));
    await user.click(screen.getByRole('button', { name: s.ui.restore }));
    expect(
      screen.getByRole('button', { name: (name) => name.startsWith(s.ui.restoreArmed) }),
    ).toHaveTextContent('2026-12-30');
  });

  it('says it for a pasted one', async () => {
    const { user } = device();
    await user.click(screen.getByRole('textbox'));
    await user.paste(made(LATE));
    expect(screen.getByRole('status')).toHaveTextContent('2026-12-30');
  });

  it('says no day for one that cannot be read', async () => {
    const { user } = device();
    await user.click(screen.getByRole('textbox'));
    await user.paste(made('yesterday-ish'));
    expect(screen.getByRole('status').textContent).toBe(s.backup.describe(1, 0, null));
  });
});
