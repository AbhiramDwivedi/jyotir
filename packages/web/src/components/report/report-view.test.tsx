// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import type { ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { ReportView } from './report-view';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };
const WINDOW: ShareV1 = { ...NEHRU_SHARE, timeAccuracy: { plusMinusMin: 30 } };

let exact: FullFacts;
let unknown: FullFacts;
let window30: FullFacts;
beforeAll(async () => {
  [exact, unknown, window30] = await Promise.all([
    computeFixture(),
    computeFixture(UNKNOWN),
    computeFixture(WINDOW),
  ]);
}, 60_000);

describe('ReportView', () => {
  it('exact time: header, charts, planets, dasha, panchang; no readings without a reading; no uncertainty panel', async () => {
    render(<ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Jawaharlal Nehru');
    expect(screen.getByText('Exact time')).toBeTruthy();
    expect(screen.getByText('Lagna Cancer')).toBeTruthy();
    expect(screen.getByText('Moon Cancer')).toBeTruthy();
    expect(screen.queryByTestId('readings')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Chart details' })).toBeTruthy();
    expect(screen.queryByTestId('uncertainty')).toBeNull();
    expect(
      screen.getAllByRole('img').map((i) => i.getAttribute('aria-label')?.split(' chart')[0]),
    ).toEqual(['D1 Rasi', 'D9 Navamsa', 'D10 Dasamsa']);
    const table = screen.getByTestId('planet-table');
    expect(within(table).getAllByRole('row')).toHaveLength(11); // header + lagna + 9 grahas
    expect(
      screen.getByTestId('dasha-timeline').querySelectorAll('details').length,
    ).toBeGreaterThanOrEqual(9);
    expect(screen.getByText('Vara')).toBeTruthy();
    expect(screen.getByText('Nadi')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: 'South Indian' }));
    expect(document.querySelectorAll('svg[data-chart-style="south"]')).toHaveLength(3);
  });

  it('unknown time: no lagna anywhere, houses from the Moon, uncertainty panel shown', () => {
    render(<ReportView share={UNKNOWN} facts={unknown} diagnostics={[]} />);
    expect(screen.getByText('Time unknown')).toBeTruthy();
    expect(screen.queryByText(/^Lagna /)).toBeNull();
    expect(screen.getAllByText('Houses counted from the Moon (birth time unknown)')).toHaveLength(
      3,
    );
    expect(screen.getByTestId('planet-table').querySelector('tr[data-graha="Lagna"]')).toBeNull();
    expect(screen.getByTestId('uncertainty').textContent).toMatch(
      /Moon nakshatra changes from Pushya to Ashlesha/,
    );
  });

  it('a ±30 min window lists the lagna change and the lagna by birth time', () => {
    render(<ReportView share={WINDOW} facts={window30} diagnostics={[]} />);
    const u = screen.getByTestId('uncertainty');
    expect(u.textContent).toContain('Lagna changes from Cancer to Leo at 23:35');
    expect(u.textContent).toMatch(/23:00–23:35: Cancer/);
    // as of 1989-11-14: Saturn mahadasha (the open one) and exactly one highlighted MD
    const open = screen.getByTestId('dasha-timeline').querySelectorAll('details[open]');
    expect(open).toHaveLength(1);
    expect(open[0]?.querySelector('summary')?.textContent).toMatch(/^Saturn mahadasha/);
  });
});
