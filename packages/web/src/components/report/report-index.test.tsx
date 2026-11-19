// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ReadingResult } from '../../lib/engine-client';
import type { ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { readingFor } from '../../worker/reading';
import { ReportView } from './report-view';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };

let exact: FullFacts;
let unknown: FullFacts;
let readingExact: ReadingResult;
beforeAll(async () => {
  [exact, unknown] = await Promise.all([computeFixture(), computeFixture(UNKNOWN)]);
  readingExact = readingFor(exact, { asOf: NEHRU_SHARE.asOf as never, gender: NEHRU_SHARE.gender });
}, 60_000);

function linkedIds(): string[] {
  const nav = screen.getByRole('navigation', { name: 'Report contents' });
  return within(nav)
    .getAllByRole('link')
    .map((a) => (a.getAttribute('href') ?? '').replace(/^#/, ''));
}

describe('report index', () => {
  it('links every rendered section and domain card, in page order, to ids that exist', () => {
    const { container } = render(
      <ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} reading={readingExact} />,
    );
    const ids = linkedIds();
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(container.querySelector(`[id="${id}"]`), id).not.toBeNull();
    expect(ids).toEqual(expect.arrayContaining(['readings', 'year', 'chart-details', 'glossary']));
    expect(ids).toContain('domain-marriage');
    expect(ids).toContain('popular');
    // document order = list order
    const pos = ids.map((id) => {
      const el = container.querySelector(`[id="${id}"]`) as Element;
      return Array.from(container.querySelectorAll('[id]')).indexOf(el);
    });
    expect(pos).toEqual([...pos].sort((a, b) => a - b));
    // one link per domain card the page renders
    const cards = container.querySelectorAll('[data-testid^="domain-"][id^="domain-"]');
    for (const c of Array.from(cards)) expect(ids).toContain(c.id);
  });

  it('without readings it lists only what renders (no readings, no uncertainty at exact time)', () => {
    const { container } = render(<ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} />);
    const ids = linkedIds();
    expect(ids).not.toContain('readings');
    expect(ids).not.toContain('uncertainty');
    expect(ids).not.toContain('glossary');
    for (const id of ids) expect(container.querySelector(`[id="${id}"]`), id).not.toBeNull();
  });

  it('unknown time adds the uncertainty panel link', () => {
    const { container } = render(<ReportView share={UNKNOWN} facts={unknown} diagnostics={[]} />);
    const ids = linkedIds();
    expect(ids).toContain('uncertainty');
    for (const id of ids) expect(container.querySelector(`[id="${id}"]`), id).not.toBeNull();
  });

  it('never skips a heading level down the page', () => {
    const { container } = render(
      <ReportView share={NEHRU_SHARE} facts={exact} diagnostics={[]} reading={readingExact} />,
    );
    const levels = Array.from(container.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) =>
      Number(h.tagName[1]),
    );
    expect(levels[0]).toBe(1);
    // no skipped level: each heading is at most one deeper than the one before it
    const jumps = levels.slice(1).map((l, i) => l - (levels[i] ?? 0));
    expect(Math.max(...jumps)).toBeLessThanOrEqual(1);
  });
});
