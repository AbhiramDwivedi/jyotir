// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { bphsModel } from '../../lib/bphs-model';
import { displayInstant } from '../../lib/report-model';
import type { ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { BphsSection } from './bphs-section';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };

let exact: FullFacts;
let unknown: FullFacts;
beforeAll(async () => {
  [exact, unknown] = await Promise.all([computeFixture(), computeFixture(UNKNOWN)]);
}, 60_000);

describe('BphsSection', () => {
  it('shows sixteen vargas for the lagna and nine grahas, with the Cancer lagna in D1', () => {
    render(<BphsSection model={bphsModel(exact, displayInstant(exact))} />);
    const table = within(screen.getByTestId('shodashavarga-table'));
    expect(table.getAllByRole('columnheader')).toHaveLength(17);
    expect(table.getAllByRole('row')).toHaveLength(11);
    // Nehru's lagna is Cancer (published chart); D1 is the first varga column.
    const lagnaRow = document.querySelector('[data-point="Lagna"]');
    expect(lagnaRow?.querySelectorAll('td')[0]?.textContent).toBe('Can');
    expect(within(screen.getByTestId('vimshopaka-table')).getAllByRole('row')).toHaveLength(8);
    expect(within(screen.getByTestId('chara-karakas')).getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByTestId('jaimini-signs').textContent).toContain('Arudha lagna');
    expect(screen.getByTestId('bhava-bala-table')).toBeTruthy();
    expect(within(screen.getByTestId('special-points')).getAllByRole('listitem')).toHaveLength(5);
  });

  it('without a birth time: no lagna row, no bhava bala, and says why', () => {
    render(<BphsSection model={bphsModel(unknown, displayInstant(unknown))} />);
    expect(document.querySelector('[data-point="Lagna"]')).toBeNull();
    expect(screen.queryByTestId('bhava-bala-table')).toBeNull();
    expect(screen.queryByTestId('special-points')).toBeNull();
    expect(screen.getByTestId('bphs-time-unknown')).toBeTruthy();
    expect(screen.getByTestId('jaimini-signs').textContent).not.toContain('Arudha lagna');
  });
});
