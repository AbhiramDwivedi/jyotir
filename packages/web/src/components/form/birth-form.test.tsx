// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShareV1 } from '../../lib/share-link';
import { stubPlaceSearch } from '../../test/stub-places';
import { BirthForm } from './birth-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(cleanup);

const setup = () => {
  const onShare = vi.fn<(s: ShareV1) => void>();
  render(<BirthForm search={stubPlaceSearch()} today="2026-10-20" onShare={onShare} />);
  return { onShare, user: userEvent.setup() };
};

describe('BirthForm', () => {
  it('shows friendly errors next to the fields and does not submit', async () => {
    const { onShare, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Generate birth chart' }));
    expect(onShare).not.toHaveBeenCalled();
    expect(screen.getByText('Please correct the 3 highlighted fields.')).toBeTruthy();
    const date = screen.getByLabelText('Date of birth');
    expect(date.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Please enter the date of birth.')).toBeTruthy();
    expect(screen.getByText(/Please enter the time of birth/)).toBeTruthy();
    expect(screen.getByText('Please search for the place of birth and pick it.')).toBeTruthy();
    expect(document.activeElement).toBe(date);
  });

  it('rejects an impossible date', async () => {
    const { onShare, user } = setup();
    fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '2027-03-01' } });
    await user.click(screen.getByRole('button', { name: 'Generate birth chart' }));
    expect(screen.getByText('The date of birth is in the future.')).toBeTruthy();
    expect(onShare).not.toHaveBeenCalled();
  });

  it('submits a complete form as a share payload (place search, LMT)', async () => {
    const { onShare, user } = setup();
    await user.type(screen.getByLabelText('Name (optional)'), 'Jawaharlal Nehru');
    await user.click(screen.getByLabelText('Male'));
    fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '1889-11-14' } });
    fireEvent.change(screen.getByLabelText('Time of birth (local clock)'), {
      target: { value: '23:30' },
    });
    await user.type(screen.getByLabelText('Town or city'), 'Prayag');
    await user.click(
      await screen.findByRole('option', { name: /Prayagraj, Uttar Pradesh, India/ }),
    );
    await user.selectOptions(screen.getByLabelText('Time zone'), 'lmt');
    await user.click(screen.getByRole('button', { name: 'Generate birth chart' }));
    expect(onShare).toHaveBeenCalledWith({
      name: 'Jawaharlal Nehru',
      gender: 'male',
      localDate: '1889-11-14',
      localTime: '23:30',
      timeAccuracy: 'exact',
      lat: 25.44478,
      lon: 81.84322,
      tz: 'LMT',
      asOf: '2009-11-12', // 120 years less 2 days (dasha cycle end)
      place: 'Prayagraj, Uttar Pradesh, India',
    });
  });

  it('the coordinates path takes an IANA zone or a UTC offset', async () => {
    const { onShare, user } = setup();
    fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '2000-01-15' } });
    await user.selectOptions(screen.getByLabelText('How accurate is the birth time?'), 'unknown');
    await user.click(screen.getByRole('button', { name: 'Enter coordinates instead' }));
    await user.type(screen.getByLabelText('Latitude (north positive)'), '28.61');
    await user.type(screen.getByLabelText('Longitude (east positive)'), '77.21');
    await user.selectOptions(screen.getByLabelText('Time zone'), 'offset');
    await user.type(screen.getByLabelText('UTC offset'), 'IST');
    await user.click(screen.getByRole('button', { name: 'Generate birth chart' }));
    expect(screen.getByText('Enter an offset such as +05:30 or -04:00.')).toBeTruthy();
    await user.clear(screen.getByLabelText('UTC offset'));
    await user.type(screen.getByLabelText('UTC offset'), '+05:30');
    await user.click(screen.getByRole('button', { name: 'Generate birth chart' }));
    expect(onShare).toHaveBeenCalledWith(
      expect.objectContaining({
        timeAccuracy: 'unknown',
        lat: 28.61,
        lon: 77.21,
        offsetOverride: 19800,
      }),
    );
    expect(onShare.mock.calls[0]?.[0]).not.toHaveProperty('localTime');
  });
});
