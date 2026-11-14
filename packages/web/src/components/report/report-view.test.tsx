// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
    ).toEqual(['D1 Rasi', 'D7 Saptamsa', 'D9 Navamsa', 'D10 Dasamsa']);
    const table = screen.getByTestId('planet-table');
    expect(within(table).getAllByRole('row')).toHaveLength(11); // header + lagna + 9 grahas
    expect(screen.getByTestId('houses-table').querySelectorAll('tbody tr')).toHaveLength(12);
    expect(
      screen.getByTestId('dasha-timeline').querySelectorAll('details').length,
    ).toBeGreaterThanOrEqual(9);
    expect(screen.getByText('Vara')).toBeTruthy();
    expect(screen.getByText('Nadi')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: 'South Indian' }));
    expect(document.querySelectorAll('svg[data-chart-style="south"]')).toHaveLength(4);
  }, 120_000); // heavy render: the 20 s default times out under full parallel load on Windows

  it('unknown time: no lagna anywhere, houses from the Moon, uncertainty panel shown', () => {
    render(<ReportView share={UNKNOWN} facts={unknown} diagnostics={[]} />);
    expect(screen.getByText('Time unknown')).toBeTruthy();
    expect(screen.queryByText(/^Lagna /)).toBeNull();
    expect(screen.getAllByText('Houses counted from the Moon (birth time unknown)')).toHaveLength(
      4,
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
    const open = screen
      .getByTestId('dasha-timeline')
      .querySelectorAll('details[data-level="MD"][open]');
    expect(open).toHaveLength(1);
    expect(open[0]?.querySelector('summary')?.textContent).toMatch(/^Saturn mahadasha/);
  });
});

describe('dasha display: exact dates, pratyantars, changes card, as-of control', () => {
  const DELHI: ShareV1 = {
    ...NEHRU_SHARE,
    localDate: '1990-05-15',
    localTime: '10:20',
    lat: 28.61,
    lon: 77.21,
    tz: 'Asia/Kolkata',
    offsetOverride: 19_800, // the zone file loader reads from disk, which jsdom cannot
    asOf: '2026-11-14',
    place: 'Delhi, IN',
  };
  let delhi: FullFacts;
  beforeAll(async () => {
    delhi = await computeFixture(DELHI);
  }, 60_000);

  it('every antardasha and pratyantar row shows start and end to the minute, with a zone and a duration', () => {
    render(<ReportView share={DELHI} facts={delhi} diagnostics={[]} />);
    const tl = screen.getByTestId('dasha-timeline');
    const stamp = /\d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2} (IST|UTC\+05:30)/g;
    const ad = tl.querySelector(
      'details[data-level="MD"][open] details[data-level="AD"]:not([open])',
    );
    const adText = ad?.querySelector('summary')?.textContent ?? '';
    expect(adText.match(stamp)).toHaveLength(2);
    expect(adText).toMatch(/→/);
    expect(adText).toMatch(/\d+ (years?|months?|days?)/);
    const pds = tl.querySelectorAll('li[data-level="PD"]');
    expect(pds.length).toBeGreaterThan(9 * 9 * 5);
    expect(
      tl
        .querySelector('details[data-level="MD"][open] li[data-level="PD"]')
        ?.textContent.match(stamp),
    ).toHaveLength(2);
    // the open mahadasha has its antardasha open and its pratyantar highlighted
    expect(tl.querySelectorAll('details[data-level="AD"][open]')).toHaveLength(1);
    expect(tl.querySelectorAll('li[data-level="PD"].font-semibold')).toHaveLength(1);
  });

  it('the changes card names what is running now and lists changes for 2026 and 2027 only', () => {
    render(<ReportView share={DELHI} facts={delhi} diagnostics={[]} />);
    const card = screen.getByTestId('dasha-changes');
    expect(
      within(card).getByRole('heading', { name: 'Dasha changes: this year and next' }),
    ).toBeTruthy();
    const now = screen.getByTestId('dasha-now').textContent;
    expect(now).toMatch(
      /^Now running \(as of 14 Nov 2026\): \w+ MD \(until .*\), \w+ AD \(until .*\), \w+ PD \(until .*\)$/,
    );
    expect(card.textContent).toMatch(/1 January 2026 to 31 December 2027/);
    const items = [...screen.getByTestId('dasha-change-list').querySelectorAll('li')];
    expect(items.length).toBeGreaterThan(10);
    const years = items.map((li) => Number(/\d{4}/.exec(li.textContent)?.[0]));
    expect(Math.min(...years)).toBe(2026);
    expect(Math.max(...years)).toBe(2027);
    expect(items[0]?.textContent).toMatch(/→/);
    // the card sits before the full cycle list
    expect(
      card.compareDocumentPosition(screen.getByTestId('dasha-timeline')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('the as-of control shows the date and reports a new one; no control without a handler', () => {
    const picked: string[] = [];
    const { rerender } = render(
      <ReportView
        share={DELHI}
        facts={delhi}
        diagnostics={[]}
        onAsOfChange={(d) => picked.push(d)}
      />,
    );
    const input = screen.getByTestId<HTMLInputElement>('asof-input');
    expect(input.value).toBe('2026-11-14');
    expect(input.max).toBe('2110-05-13'); // 120 years after the birth, less 2 days
    fireEvent.change(input, { target: { value: '2027-03-02' } });
    expect(picked).toEqual(['2027-03-02']);
    rerender(<ReportView share={DELHI} facts={delhi} diagnostics={[]} />);
    expect(screen.queryByTestId('asof-input')).toBeNull();
  });
});
