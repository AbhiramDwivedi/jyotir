// @vitest-environment jsdom
import { yogaReport, type FullFacts, type YogaReport } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import type { ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { ReportView } from './report-view';
import { YogasSection } from './yogas-section';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };

let exact: FullFacts;
let unknown: FullFacts;
beforeAll(async () => {
  [exact, unknown] = await Promise.all([computeFixture(), computeFixture(UNKNOWN)]);
}, 60_000);

const nehru = () => {
  const r = yogaReport(exact);
  if (!r.ok) throw new Error('yogaReport failed');
  return r;
};

describe('YogasSection', () => {
  it('Nehru (Cancer lagna): shows the published yogas with Sanskrit names and sources', () => {
    render(<YogasSection yogas={nehru()} />);
    const found = within(screen.getByTestId('yogas-found'));
    const names = found.getAllByRole('heading', { level: 5 }).map((h) => h.textContent);
    const joined = names.join(' | ');
    for (const n of ['Malavya yoga', 'Sunapha yoga', 'Ubhayachari yoga', 'Harsha yoga'])
      expect(joined).toContain(n);
    expect(joined).toContain('(मालव्य योग)');
    // A Mars yogakaraka raja yoga (Mars rules 5 and 10 from a Cancer lagna).
    const mars = nehru().value.found.find(
      (f) => f.group === 'raja' && f.lordships.some((l) => l.graha === 'Mars'),
    );
    expect(mars).toBeDefined();
    const raja = document.querySelector(`[data-yoga="${mars?.key ?? ''}"]`);
    expect(raja?.textContent).toContain('Mars rules houses 5 and 10');
    expect(raja?.textContent).toContain('Houses counted from the lagna');
    expect(raja?.textContent).toMatch(/Source: (BPHS|Phaladipika) /);
  });

  it('groups findings under a heading per group, with common combinations last (ADR 0027)', () => {
    render(<YogasSection yogas={nehru()} />);
    const found = screen.getByTestId('yogas-found');
    const groups = [...found.querySelectorAll('[data-yoga-group]')].map((s) =>
      s.getAttribute('data-yoga-group'),
    );
    expect(groups).toContain('pancha-mahapurusha');
    expect(new Set(groups).size).toBe(groups.length);
    expect(found.querySelector('[data-yoga-group="chandra"] h4')?.textContent).toBe(
      'Chandra (from the Moon)',
    );
    // Nehru's seven grahas fill six signs: Damini, a sankhya nabhasa yoga, marked common.
    const common = within(screen.getByTestId('yogas-common'));
    expect(common.getByText('Common combinations')).toBeTruthy();
    expect(common.getAllByTestId('yoga-finding').map((li) => li.getAttribute('data-yoga'))).toEqual(
      ['damini'],
    );
    expect(found.lastElementChild?.getAttribute('data-testid')).toBe('yogas-common');
  });

  it('says "rules house" for one house and leaves out a node, which rules no house', () => {
    const r = nehru();
    const base = r.value.found[0];
    if (base === undefined) throw new Error('no finding');
    const finding = {
      ...base,
      key: 'test:Sun+Rahu',
      lordships: [
        { graha: 'Sun', houses: [5] },
        { graha: 'Rahu', houses: [] },
      ],
    } as typeof base;
    render(
      <YogasSection yogas={{ ...r, value: { ...r.value, found: [finding], timeDependent: [] } }} />,
    );
    const li = document.querySelector('[data-yoga="test:Sun+Rahu"]');
    expect(li?.textContent).toContain('Sun rules house 5');
    expect(li?.textContent).not.toContain('Sun rules houses');
    expect(li?.textContent).not.toContain('Rahu rules');
  });

  it('shows a visible marker on a source whose reference is not yet verified, and only there', () => {
    const r = nehru();
    render(<YogasSection yogas={r} />);
    const unverified = [...r.value.found, ...r.value.timeDependent].filter(
      (f) => !f.source.locatorChecked,
    );
    expect(screen.queryAllByTestId('yoga-unverified')).toHaveLength(unverified.length);
    for (const f of r.value.found) {
      const li = document.querySelector(`[data-yoga="${f.key}"]`);
      expect(li?.querySelector('[data-testid="yoga-unverified"]') !== null).toBe(
        !f.source.locatorChecked,
      );
    }
  });

  it('labels popular-tradition findings', () => {
    const r = nehru();
    render(<YogasSection yogas={r} />);
    const popular = [...r.value.found, ...r.value.timeDependent].filter(
      (f) => f.tradition === 'popular',
    );
    expect(screen.queryAllByTestId('yoga-popular')).toHaveLength(popular.length);
    for (const b of screen.queryAllByTestId('yoga-popular'))
      expect(b.textContent).toBe('popular tradition');
  });

  it('lists every definition in a collapsed "All yogas checked" list', () => {
    const r = nehru();
    render(<YogasSection yogas={r} />);
    const details = screen.getByTestId<HTMLDetailsElement>('yogas-checked');
    expect(details.open).toBe(false);
    expect(within(details).getAllByRole('listitem')).toHaveLength(r.value.checked.length);
    const malavya = details.querySelector('[data-yoga-check="malavya"]');
    expect(malavya?.getAttribute('data-outcome')).toBe('found');
    expect(details.querySelector('[data-yoga-check="kemadruma"]')?.textContent).toContain(
      'not found',
    );
  });

  it('time-dependent and varying findings are shown apart, with the birth-time note', () => {
    const base = nehru().value;
    const [f, g] = base.found;
    if (!f || !g) throw new Error('need two findings');
    const report: YogaReport = {
      ...base,
      found: [{ ...f, detailsVary: true }],
      timeDependent: [g],
    };
    render(<YogasSection yogas={{ ok: true, value: report, diagnostics: [] }} />);
    const dep = within(screen.getByTestId('yogas-time-dependent'));
    expect(dep.getByText(/depend on the exact birth time/)).toBeTruthy();
    expect(dep.getAllByTestId('yoga-finding')).toHaveLength(1);
    expect(
      within(screen.getByTestId('yogas-found')).getByTestId('yoga-varies').textContent,
    ).toMatch(/exact birth time/);
  });

  it('unknown birth time: explains it in plain words and marks unchecked yogas', () => {
    const r = yogaReport(unknown);
    if (!r.ok) throw new Error('yogaReport failed');
    render(<YogasSection yogas={r} />);
    expect(screen.getByTestId('yogas-time-unknown').textContent).toMatch(
      /birth time is not known.*lagna/,
    );
    const outcomes = [...document.querySelectorAll('[data-yoga-check]')].map((e) =>
      e.getAttribute('data-outcome'),
    );
    expect(outcomes).toContain('notEvaluated');
  });

  it('a failed report shows a notice instead of the list', () => {
    render(
      <YogasSection
        yogas={{
          ok: false,
          diagnostics: [{ code: 'INVALID_INPUT', severity: 'error', message: 'm' }],
        }}
      />,
    );
    expect(screen.getByTestId('yogas-failed')).toBeTruthy();
  });
});

describe('ReportView yogas', () => {
  it('shows the section inside Chart details when yogas are given, and hides it when absent', () => {
    const { unmount } = render(
      <ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} yogas={nehru()} />,
    );
    expect(within(screen.getByTestId('chart-details')).getByTestId('yogas')).toBeTruthy();
    unmount();
    render(<ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} />);
    expect(screen.queryByTestId('yogas')).toBeNull();
  });
});
