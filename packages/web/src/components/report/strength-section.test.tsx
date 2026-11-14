// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { displayInstant } from '../../lib/report-model';
import type { ShareV1 } from '../../lib/share-link';
import { strengthModel } from '../../lib/strength-model';
import { omit } from '../../lib/utils';
import { ReportView } from './report-view';
import { StrengthSection } from './strength-section';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };

let exact: FullFacts;
let unknown: FullFacts;
beforeAll(async () => {
  [exact, unknown] = await Promise.all([computeFixture(), computeFixture(UNKNOWN)]);
}, 60_000);

const model = () => strengthModel(exact, displayInstant(exact));

describe('StrengthSection', () => {
  it('shows one Shadbala row per graha with the BPHS minimums', () => {
    render(<StrengthSection model={model()} />);
    const table = within(screen.getByTestId('shadbala-table'));
    const minimum = (g: string) =>
      document.querySelector(`[data-graha="${g}"] [data-cell="required"]`)?.textContent;
    const expected = {
      Sun: '6.5',
      Moon: '6',
      Mars: '5',
      Mercury: '7',
      Jupiter: '6.5',
      Venus: '5.5',
      Saturn: '5',
    };
    for (const [g, v] of Object.entries(expected)) expect(minimum(g)).toBe(v);
    expect(table.getAllByRole('row')).toHaveLength(8);
    expect(screen.getByTestId('shadbala-note').textContent).toContain('ADR 0013');
    expect(screen.getByTestId('shadbala-note').textContent).toContain('not yet been checked');
  });

  it('agrees with the engine on rupas, ratio and meets-minimum', () => {
    const m = model();
    if (!m) throw new Error('no strength');
    render(<StrengthSection model={m} />);
    for (const r of m.shadbala) {
      const row = document.querySelector(`[data-graha="${r.graha}"]`);
      expect(row?.querySelector('[data-cell="rupas"]')?.textContent).toBe(r.rupas.toFixed(2));
      expect(row?.querySelector('[data-cell="ratio"]')?.textContent).toBe(r.ratio.toFixed(2));
      expect(row?.querySelector('[data-cell="meets"]')?.textContent).toContain(
        r.meetsMinimum ? 'Yes' : 'No',
      );
      expect(r.meetsMinimum).toBe(r.rupas >= r.required);
    }
  });

  it('SAV sums to 337, with a house number for each of the 12 signs', () => {
    render(<StrengthSection model={model()} />);
    expect(screen.getByTestId('sav-total').textContent).toBe('337');
    const cells = [...document.querySelectorAll('[data-sav]')];
    expect(cells).toHaveLength(12);
    expect(cells.reduce((a, c) => a + Number(c.textContent), 0)).toBe(337);
    const houses = [...document.querySelectorAll('[data-row="house"] td')]
      .map((c) => Number(c.textContent))
      .filter((n) => n > 0);
    expect([...houses].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    // Nehru has a Cancer lagna: Cancer is house 1 and Gemini house 12.
    expect(houses[3]).toBe(1);
    expect(houses[2]).toBe(12);
  });

  it('BAV row totals match the classical totals', () => {
    render(<StrengthSection model={model()} />);
    const expected = {
      Sun: 48,
      Moon: 49,
      Mars: 39,
      Mercury: 54,
      Jupiter: 56,
      Venus: 52,
      Saturn: 39,
    };
    for (const [g, v] of Object.entries(expected)) {
      const row = document.querySelector(`[data-bav="${g}"]`);
      expect(row?.querySelector('[data-cell="bav-total"]')?.textContent).toBe(String(v));
    }
    expect(screen.getByTestId('bav-details').tagName).toBe('DETAILS');
  });

  it('says plainly that the tables need a birth time when it is unknown', () => {
    expect(strengthModel(unknown, displayInstant(unknown))).toBeUndefined();
    render(<StrengthSection model={undefined} />);
    expect(screen.getByTestId('strength-time-unknown').textContent).toContain('need a birth time');
    expect(screen.queryByTestId('shadbala-table')).toBeNull();
    expect(screen.queryByTestId('sav-table')).toBeNull();
  });

  it('marks a graha whose minimum flips inside the birth-time window', () => {
    const m = model();
    if (!m) throw new Error('no strength');
    const flipped = {
      ...m,
      shadbalaVaries: true,
      shadbala: m.shadbala.map((r) => (r.graha === 'Mercury' ? { ...r, varies: true } : r)),
    };
    render(<StrengthSection model={flipped} />);
    expect(screen.getByTestId('shadbala-varies-note').textContent).toContain('exact birth time');
    const marked = screen.getAllByTestId('shadbala-varies');
    expect(marked).toHaveLength(1);
    expect(marked[0]?.closest('tr')?.getAttribute('data-graha')).toBe('Mercury');
  });

  it('is part of the report, for a known and an unknown birth time', () => {
    render(<ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} />);
    expect(screen.getByTestId('sav-total').textContent).toBe('337');
    cleanup();
    render(<ReportView share={UNKNOWN} facts={unknown} diagnostics={[]} />);
    expect(screen.getByTestId('strength-time-unknown')).toBeTruthy();
  });
});
