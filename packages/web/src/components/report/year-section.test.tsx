// @vitest-environment jsdom
import type { FullFacts, TransitReport } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { computeWithTransits, NEHRU_SHARE } from '../../test/nehru-facts';
import { segmentAt } from '../../lib/report-model';
import { YearSection } from './year-section';

const SHARE = {
  ...NEHRU_SHARE,
  localDate: '1990-01-15',
  localTime: '12:00',
  tz: 'Asia/Kolkata',
  offsetOverride: 19800, // no tzdata fetch under jsdom
  asOf: '2025-06-15',
} as const;

let facts: FullFacts;
let report: TransitReport;
beforeAll(async () => {
  ({ facts, transits: report } = await computeWithTransits(SHARE));
}, 60_000);
afterEach(cleanup);

const view = (transits: TransitReport | undefined, failed = false) => {
  const periods = segmentAt(facts.dasha.periods, facts.resolved.utc).value;
  const current = segmentAt(facts.dasha.currentAsOf, facts.resolved.utc).value;
  return render(
    <YearSection
      periods={periods}
      current={current}
      asOfIso="2025-06-15"
      zone={{ offsetSec: 19800 }}
      min="1990-01-15"
      max="2110-01-15"
      transits={
        failed
          ? {
              ok: false,
              diagnostics: [{ code: 'INVALID_INPUT', severity: 'error', message: 'x', path: '/' }],
            }
          : transits
            ? { ok: true, value: transits, diagnostics: [] }
            : undefined
      }
    />,
  );
};

describe('YearSection', () => {
  it('shows the ashtama status with exact dates, the timeline and the slow-planet table', () => {
    view(report);
    expect(
      screen.getByRole('heading', { level: 2, name: 'This year and next (2025 and 2026)' }),
    ).toBeTruthy();
    expect(screen.getByTestId('saturn-current').textContent).toMatch(
      /Ashtama shani.*is running:.*2025.*2028/,
    );
    const tl = screen.getByTestId('year-timeline');
    expect(tl.textContent).toMatch(
      /Saturn enters Pisces — \d+(st|nd|rd|th) from lagna, 8th from Moon/,
    );
    expect(tl.textContent).toMatch(/Jupiter enters Cancer/);
    expect(tl.textContent).toMatch(/Saturn turns retrograde in Pisces/);
    const rows = within(screen.getByTestId('slow-planets')).getAllByRole('row');
    expect(rows).toHaveLength(5); // header + Saturn, Jupiter, Rahu, Ketu
    expect(within(rows[1] as HTMLElement).getByText('Pisces')).toBeTruthy();
    expect(screen.queryByTestId('transits-segmented')).toBeNull();
  });

  it('hides Sun, Mercury and Venus sign changes until the toggle is on', async () => {
    view(report);
    const entries = (): string[] =>
      Array.from(
        screen.getByTestId('year-timeline').querySelectorAll('li[data-kind="ingress"]'),
      ).map((li) => li.textContent);
    expect(entries().some((x) => /^.*(Sun|Mercury|Venus) enters/.test(x))).toBe(false);
    await userEvent.setup().click(screen.getByTestId('fast-toggle'));
    expect(entries().some((x) => /(Sun|Mercury|Venus) enters/.test(x))).toBe(true);
  });

  it('warns when the natal Moon or lagna sign varies', () => {
    view({ ...report, natal: { ...report.natal, moonSignVaries: true } });
    expect(screen.getByTestId('transits-segmented')).toBeTruthy();
  });

  it('falls back to the dasha list when the transits failed', () => {
    view(undefined, true);
    expect(screen.getByTestId('transits-failed')).toBeTruthy();
    expect(screen.queryByTestId('year-timeline')).toBeNull();
    expect(screen.getByTestId('dasha-now')).toBeTruthy();
  });
});
