// @vitest-environment jsdom
/**
 * R1b pre-release fixes on the report: B3 (the 'at the stated time' tables use the stated
 * instant), S7 (unknown time: dasha and positions), S12/S13 (header, boundary notice, engine
 * line), N1 (print), N5/N7 (as-of date and the 120-year dasha cycle).
 * Independent facts: Swiss Ephemeris positions at the stated instant (housesEx / calcUt), the
 * calendar, and the 120-year length of the Vimshottari cycle.
 */
import type { Diagnostic, FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { chooseAsOf, dashaCycleEnd, withinDashaCycle } from '../../lib/birth-form';
import {
  boundaryNotice,
  currentOptions,
  displayInstant,
  fmtDeg,
  lagnaRow,
  notices,
  planetRows,
} from '../../lib/report-model';
import type { ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { computeFixture, computeResult, NEHRU_SHARE, testSwe } from '../../test/nehru-facts';
import type { LoadedSwe } from '../../worker/load-swe';
import { asOfNotices } from './report-page';

type BodyId = Parameters<LoadedSwe['calcUt']>[1];
import { provenanceLine, ReportView } from './report-view';

afterEach(cleanup);

const DELHI_WINDOW: ShareV1 = {
  name: 'Delhi test',
  gender: 'unspecified',
  localDate: '2024-03-15',
  localTime: '14:00',
  timeAccuracy: { plusMinusMin: 30 },
  lat: 28.6519,
  lon: 77.2314,
  tz: 'Asia/Kolkata',
  // IST as a fixed offset: the zone file loader reads from disk, which jsdom cannot
  offsetOverride: 19_800,
  asOf: '2026-10-20',
  place: 'Delhi, Delhi, India',
};
const DELHI_UNKNOWN: ShareV1 = { ...omit(DELHI_WINDOW, 'localTime'), timeAccuracy: 'unknown' };

let win: FullFacts;
let winDiags: readonly Diagnostic[];
let unknown: FullFacts;
let nehru: FullFacts;
beforeAll(async () => {
  const r = await computeResult(DELHI_WINDOW);
  if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
  win = r.value;
  winDiags = r.diagnostics;
  [unknown, nehru] = await Promise.all([computeFixture(DELHI_UNKNOWN), computeFixture()]);
}, 60_000);

const norm = (x: number): number => ((x % 360) + 360) % 360;
const jd = (iso: string): number => Date.parse(iso) / 86_400_000 + 2440587.5;
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo'] as const;

describe('B3: a ±30 min chart shows the stated instant', () => {
  it('lagna row: Cancer 3°43′ at 14:00 IST, as Swiss Ephemeris gives it (not 4°40′)', async () => {
    const swe = await testSwe();
    const t = jd(win.resolved.utc);
    const h = swe.housesEx(t, { lat: DELHI_WINDOW.lat, lon: DELHI_WINDOW.lon }, 'W', {
      sidereal: true,
    });
    if (!h.ok) throw new Error('housesEx');
    const asc = norm(h.value.ascendant);
    expect(win.resolved.utc).toBe('2024-03-15T08:30:00Z');
    expect(SIGNS[Math.floor(asc / 30)]).toBe('Cancer');
    const row = lagnaRow(win, displayInstant(win));
    expect(row?.sign).toBe('Cancer');
    expect(row?.degree).toBe(fmtDeg(asc % 30));
    expect(row?.degree).toBe('3°43′');
    for (const p of planetRows(win, displayInstant(win))) {
      // Swiss Ephemeris body ids SE_SUN 0, SE_MOON 1, SE_MARS 4 (web may not import swe-wasm)
      const body = ({ Sun: 0, Moon: 1, Mars: 4 } as Record<string, BodyId | undefined>)[p.graha];
      if (body === undefined) continue;
      const c = swe.calcUt(t, body, { sidereal: true });
      if (!c.ok) throw new Error('calcUt');
      expect(p.degree, p.graha).toBe(fmtDeg(norm(c.value.lon) % 30));
    }
  });

  it('the table shows that row and says which instant it is', () => {
    render(<ReportView share={DELHI_WINDOW} facts={win} diagnostics={winDiags} />);
    const lagna = screen.getByTestId('planet-table').querySelector('tr[data-graha="Lagna"]');
    expect(lagna?.textContent).toContain('3°43′');
    expect(screen.getByTestId('planets-note').textContent).toBe(
      'At the stated birth time, 14:00 local time.',
    );
  });
});

describe('S12: header and boundary notice', () => {
  const near = (point: string, minutes: number, extra: object = {}): Diagnostic => ({
    code: 'BOUNDARY_NEAR',
    severity: 'warning',
    message: `${point} is ${minutes.toFixed(2)} birth-time minutes from a boundary`,
    path: `/${point}/${JSON.stringify(extra)}`,
    data: { point, minutes, boundary: 'pada', ...extra },
  });

  it('several boundary diagnostics become one plain sentence without decimals', () => {
    const n = notices([
      near('Lagna', 1.83, { boundary: 'nakshatra' }),
      near('Lagna', 1.83, { varga: 'D9', boundary: 'navamsa' }),
      near('Lagna', 3.39, { varga: 'D10', boundary: 'dasamsa' }),
    ]);
    expect(n).toHaveLength(1);
    expect(n[0]?.text).toBe(
      "Your birth time is close to a boundary; if it is off by about 2 minutes, the lagna's nakshatra, navamsa and dasamsa readings change.",
    );
    expect(boundaryNotice([near('Lagna', 3.2, { varga: 'D9', boundary: 'navamsa' })])?.text).toBe(
      'Your birth time is close to a boundary; if it is off by about 3 minutes, the navamsa reading changes.',
    );
    expect(boundaryNotice([near('Moon', 0.3, { boundary: 'sign' })])?.text).toMatch(
      /about 1 minute, the Moon's sign reading changes\.$/,
    );
  });

  it('the real ±30 min chart: the notice appears once, the technical line sits in Chart details', () => {
    render(<ReportView share={DELHI_WINDOW} facts={win} diagnostics={winDiags} />);
    const shown = screen.getByTestId('notices').querySelectorAll('[data-code="BOUNDARY_NEAR"]');
    expect(winDiags.filter((d) => d.code === 'BOUNDARY_NEAR').length).toBeGreaterThan(1);
    expect(shown).toHaveLength(1);
    expect(shown[0]?.textContent).not.toMatch(/\d\.\d/);
    const header = screen.getByRole('heading', { level: 1 }).closest('header');
    expect(header?.textContent).not.toMatch(/Lahiri|UTC 2024/);
    const method = within(screen.getByTestId('chart-details')).getByTestId('method-line');
    expect(method.textContent).toContain('UTC 2024-03-15T08:30:00Z');
    expect(method.textContent).toContain('Lahiri ayanamsa');
  });
});

describe('S13 and N1: engine line and print', () => {
  it('the engine line is the page footer only (not in the print header), with no "@"', () => {
    render(<ReportView share={NEHRU_SHARE} facts={nehru} diagnostics={[]} />);
    expect(screen.getByTestId('print-header').textContent).not.toMatch(/Engine|fingerprint/);
    const footer = screen.getByTestId('provenance');
    expect(footer.tagName).toBe('FOOTER');
    // semver engine version (ADR 0014); no content version without readings
    expect(footer.textContent).toMatch(/^Engine \d+\.\d+\.\d+ · Swiss .*fingerprint [0-9a-f]{16}$/);
    expect(footer.textContent).toContain(`Engine ${nehru.provenance.engineVersion} · `);
    expect(footer.textContent).toContain('profile north-indian v1');
    expect(footer.textContent).not.toContain('@');
    expect(screen.getAllByText(/fingerprint/)).toHaveLength(1);
  });

  it('the engine line carries the content version, without its locale prefix, when readings exist', () => {
    const line = provenanceLine(nehru, 'en@0.4.1-r5');
    expect(line).toMatch(
      /^Engine \d+\.\d+\.\d+ · Content 0\.4\.1-r5 · Swiss .*fingerprint [0-9a-f]{16}$/,
    );
    expect(line).not.toContain('@');
  });

  it('notices print (print-keep); the open-one hint is screen only', () => {
    render(
      <ReportView
        share={DELHI_UNKNOWN}
        facts={unknown}
        diagnostics={[{ code: 'TIME_UNKNOWN', severity: 'info', message: '' }]}
      />,
    );
    const banner = screen.getByTestId('notices').querySelector('[data-code="TIME_UNKNOWN"]');
    expect(banner?.className).toContain('print-keep');
    const hint = screen.getByText('Open one to see its sub-periods (antardashas).');
    expect(hint.className).toContain('screen-only');
  });
});

describe('S7: unknown birth time', () => {
  it('the mahadasha as of the date differs across the day: both are named', () => {
    const o = currentOptions(unknown);
    expect(o.md.length).toBeGreaterThan(1);
    render(<ReportView share={DELHI_UNKNOWN} facts={unknown} diagnostics={[]} />);
    const note = screen.getByTestId('dasha-current-depends');
    expect(note.textContent).toMatch(
      /^As of 20 Oct 2026 the mahadasha is \w+ mahadasha or \w+ mahadasha, depending on the birth time\./,
    );
    const marks = screen.getAllByText('as of 20 Oct 2026, for some birth times');
    expect(marks).toHaveLength(o.md.length);
  });

  it('no period shows a start date before the birth; the first reads "from birth" with the balance', () => {
    render(<ReportView share={DELHI_UNKNOWN} facts={unknown} diagnostics={[]} />);
    const tl = screen.getByTestId('dasha-timeline');
    const first = tl.querySelector('[data-testid="md-dates"]')?.textContent ?? '';
    expect(first).toMatch(/^from birth \(\d+\.\d to \d+\.\d years left at birth\) → /);
    // Start dates only: with an unknown time an end date can range from years before the birth.
    const stamp = '\\d+ \\w+ \\d{4}, \\d{2}:\\d{2} UTC\\+05:30';
    const ends = new RegExp(`→ ${stamp}( – ${stamp})?`, 'g');
    const starts = tl.textContent.replace(ends, '');
    const years = [...starts.matchAll(/\b(1\d{3}|20\d{2})\b/g)].map((m) => Number(m[1]));
    expect(years.length).toBeGreaterThan(20);
    expect(Math.min(...years)).toBeGreaterThanOrEqual(2024);
    expect(screen.getByTestId('dasha-periods-for').textContent).toMatch(/between 15 Mar 2024/);
    // an antardasha already running for a late birth but starting later for an early one
    expect(tl.textContent).toMatch(/Sun\/Jupiterbirth – \d+ \w+ 202\d/);
    // an antardasha over before the earliest possible birth has no row (user feedback, 2026-11)
    expect(tl.textContent).not.toContain('before birth');
    expect(tl.textContent).not.toMatch(/(?<!\/)Sun\/Sun(before |from )?birth/);
  });

  it('exact time: the first mahadasha and the antardasha at birth read "from birth"', () => {
    render(<ReportView share={NEHRU_SHARE} facts={nehru} diagnostics={[]} />);
    const tl = screen.getByTestId('dasha-timeline');
    expect(tl.querySelector('[data-testid="md-dates"]')?.textContent).toMatch(
      /^from birth \(\d+\.\d years left at birth\) → /,
    );
    expect(tl.textContent).not.toMatch(/18[0-8]\d/); // nothing dated before 1889
    expect(tl.textContent).toContain('Mercury/Mercuryfrom birth'); // the antardasha at birth
  });

  it('the positions table says it is the middle of the day and what changes', () => {
    render(<ReportView share={DELHI_UNKNOWN} facts={unknown} diagnostics={[]} />);
    const note = screen.getByTestId('planets-note');
    expect(note.textContent).toMatch(/shown for 12:00 local time, the middle of the day/);
    expect(note.textContent).toMatch(/Moon: [a-z]/);
    expect(within(note).getByRole('link').getAttribute('href')).toBe('#uncertainty');
  });
});

describe('N5 and N7: as-of date and the 120-year dasha cycle', () => {
  it('the engine accepts the cycle end (exact and unknown time); far beyond, it fails', async () => {
    for (const s of [NEHRU_SHARE, { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' }]) {
      const end = dashaCycleEnd(s.localDate);
      expect(end).toBe('2009-11-12');
      expect((await computeResult({ ...s, asOf: end } as ShareV1)).ok).toBe(true);
      // the engine lists the periods to the end of the mahadasha running 120 years after birth
      // (Mercury, to 2025 for Nehru), so a link dated after that is the error N7 replaces
      const late = await computeResult({ ...s, asOf: '2026-01-01' } as ShareV1);
      expect(late.ok ? 'ok' : late.diagnostics[0].code).toBe('ASOF_BEYOND_DASHA');
    }
  });

  it('old births: today when inside the cycle, else its last date, and the report says so', () => {
    expect(chooseAsOf('1910-05-01', '2026-10-20')).toBe('2026-10-20');
    const s = { ...NEHRU_SHARE, asOf: chooseAsOf('1889-11-14', '2026-10-20') };
    expect(asOfNotices(s, undefined, '2026-10-20')[0]?.text).toBe(
      'The 120-year Vimshottari cycle from this birth ends in 2009, so the periods are shown as of 12 Nov 2009, the last date it covers, rather than today.',
    );
    expect(asOfNotices({ ...NEHRU_SHARE, asOf: '1989-11-14' }, undefined, '2026-10-20')).toEqual(
      [],
    );
  });

  it('a link with an as-of beyond the cycle falls back to its last date with an explanation', () => {
    const asked = { ...NEHRU_SHARE, asOf: '2026-10-20' };
    const { share, askedAsOf } = withinDashaCycle(asked);
    expect(share.asOf).toBe('2009-11-12');
    expect(askedAsOf).toBe('2026-10-20');
    expect(asOfNotices(share, askedAsOf, '2026-10-20')[0]?.text).toBe(
      'This link asks for the periods as of 20 Oct 2026, after the 120-year Vimshottari cycle from this birth ends; they are shown as of 12 Nov 2009, the last date it covers, instead.',
    );
    expect(withinDashaCycle(NEHRU_SHARE).share).toBe(NEHRU_SHARE);
  });
});
