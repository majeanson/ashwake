import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@content/locale';
import { stringsFor } from '@text/index';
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
