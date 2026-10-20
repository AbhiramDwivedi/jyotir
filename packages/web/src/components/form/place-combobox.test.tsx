// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Place } from '../../lib/places';
import { stubPlaceSearch } from '../../test/stub-places';
import { PlaceCombobox } from './place-combobox';

afterEach(cleanup);

const setup = (search = stubPlaceSearch()) => {
  const onChoose = vi.fn<(p: Place) => void>();
  const onWantCoords = vi.fn();
  render(
    <>
      <label htmlFor="pc">Town</label>
      <PlaceCombobox
        id="pc"
        search={search}
        value={undefined}
        invalid={false}
        onChoose={onChoose}
        onClear={vi.fn()}
        onWantCoords={onWantCoords}
      />
    </>,
  );
  return { onChoose, onWantCoords, user: userEvent.setup(), box: screen.getByLabelText('Town') };
};

describe('PlaceCombobox', () => {
  it('ArrowDown activates the first option, Enter picks it', async () => {
    const { onChoose, user, box } = setup();
    await user.type(box, 'Allah');
    const option = await screen.findByRole('option', { name: /Prayagraj, Uttar Pradesh, India/ });
    expect(option.textContent).toContain('also known as Allahabad');
    expect(option.textContent).toContain('Asia/Kolkata');
    expect(box.getAttribute('aria-expanded')).toBe('true');
    expect(box.getAttribute('aria-activedescendant')).toBeNull();
    await user.keyboard('{ArrowDown}');
    expect(box.getAttribute('aria-activedescendant')).toBe(option.id);
    expect(option.getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{Enter}');
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ name: 'Prayagraj' }));
    expect((box as HTMLInputElement).value).toBe('Prayagraj, Uttar Pradesh, India');
    expect(box.getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape closes the list; Devanagari input searches', async () => {
    const { user, box } = setup();
    await user.type(box, 'दिल्ली');
    expect(await screen.findByRole('option', { name: /Delhi, Delhi, India/ })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(box.getAttribute('aria-expanded')).toBe('false');
  });

  it('no match offers the coordinates path; a failing search says so', async () => {
    const { onWantCoords, user, box } = setup();
    await user.type(box, 'Xqzv');
    await user.click(await screen.findByRole('button', { name: 'Not found? Enter coordinates' }));
    expect(onWantCoords).toHaveBeenCalled();
    cleanup();
    const failing = setup({
      search: () => Promise.reject(new Error('offline')),
      nearest: () => Promise.resolve(undefined),
    });
    await failing.user.type(failing.box, 'Delhi');
    expect(await screen.findByText(/Place search is not available/)).toBeTruthy();
  });
});
