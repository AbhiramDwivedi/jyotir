// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ReadingResult } from '../../lib/engine-client';
import type { ShareV1 } from '../../lib/share-link';
import { keepParenWithWord } from '../../lib/readings-model';
import { omit } from '../../lib/utils';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { readingFor } from '../../worker/reading';
import { ReportView } from '../report/report-view';

afterEach(cleanup);

const UNKNOWN: ShareV1 = { ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' };
const WINDOW: ShareV1 = { ...NEHRU_SHARE, timeAccuracy: { plusMinusMin: 30 } };

interface Case {
  share: ShareV1;
  facts: FullFacts;
  reading: ReadingResult;
}
const cases: Record<'exact' | 'unknown' | 'window', Case> = {} as never;

beforeAll(async () => {
  for (const [k, share] of [
    ['exact', NEHRU_SHARE],
    ['unknown', UNKNOWN],
    ['window', WINDOW],
  ] as const) {
    const facts = await computeFixture(share);
    cases[k] = {
      share,
      facts,
      reading: readingFor(facts, { asOf: share.asOf as never, gender: share.gender }),
    };
  }
}, 60_000);

function need<T>(x: T | null | undefined): T {
  if (x === null || x === undefined) throw new Error('missing');
  return x;
}

/** Text as read on screen: the closed glossary notes left out. */
function seen(el: Element): string {
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('[hidden]').forEach((n) => {
    n.remove();
  });
  return c.textContent;
}

const show = (c: Case) =>
  render(<ReportView share={c.share} facts={c.facts} diagnostics={[]} reading={c.reading} />);

describe('Readings (Nehru, 1889-11-14 23:30 LMT)', () => {
  it('puts the readings before the chart details, one card per domain with a calm verdict label', () => {
    show(cases.exact);
    const readings = screen.getByTestId('readings');
    const details = screen.getByTestId('chart-details');
    expect(
      readings.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const marriage = screen.getByTestId('domain-marriage');
    const personality = screen.getByTestId('domain-personality');
    expect(within(marriage).getByRole('heading', { level: 3 }).textContent).toBe('Marriage');
    expect(within(personality).getByRole('heading', { level: 3 }).textContent).toBe(
      'Personality and temperament',
    );
    for (const card of [marriage, personality]) {
      const v = within(card).getByTestId('verdict');
      expect([
        'Favourable',
        'Leans favourable',
        'Mixed',
        'Leans challenging',
        'Challenging',
        'Not enough data',
      ]).toContain(v.textContent);
      // neutral tokens, never alarm colours
      expect(v.className).not.toMatch(/red|green|destructive/);
      expect(v.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
    // the page-level disclaimer comes before the cards
    expect(screen.getByTestId('readings-disclaimer').textContent).toMatch(
      /traditional interpretations, not scientifically validated predictions/,
    );
    // sections in plan order
    // periods: the marriage card's (every domain with period lines has its own)
    const order = ['readings', 'periods', 'popular', 'chart-details', 'glossary'].map((id) =>
      id === 'periods' ? within(marriage).getByTestId(id) : screen.getByTestId(id),
    );
    for (let i = 1; i < order.length; i++)
      expect(
        need(order[i - 1]).compareDocumentPosition(need(order[i])) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    expect(screen.getByTestId('popular').textContent).toMatch(
      /^Mangal dosha \(a marriage-matching check\): popular tradition/,
    );
  });

  it('groups findings by family under plain headings, deciding lines first, lower rungs collapsed', () => {
    show(cases.exact);
    const p = screen.getByTestId('domain-personality');
    const headings = within(p)
      .getAllByRole('heading', { level: 4 })
      .map((h) => h.firstChild?.textContent);
    expect(headings).toContain('Lagna lord, in the birth chart');
    const family = within(p)
      .getAllByTestId('family')
      .find((f) => f.textContent.startsWith('Lagna lord'));
    const deciding = within(need(family)).getByTestId('deciding-lines');
    expect(
      within(deciding)
        .getAllByTestId('finding')
        .map((l) => l.dataset.role),
    ).toEqual(['counted']);
    const more = within(need(family)).getByTestId('more-detail');
    if (!(more instanceof HTMLDetailsElement)) throw new Error('not a details');
    expect(more.open).toBe(false);
    expect(more.querySelector('summary')?.textContent).toBe(
      'More detail: 1 finding counted for less',
    );
    const lower = within(more).getByTestId('finding');
    expect(lower.dataset.role).toBe('lower-rung');
    expect(within(lower).getByTestId('role-label').textContent).toMatch(
      /^Already outweighed by the finding above/,
    );
  });

  it('Why? shows the source line, and when opened the Sanskrit verse, our translation and our note', async () => {
    show(cases.exact);
    const m = screen.getByTestId('domain-marriage');
    // the first period from asOf on (the earlier ones, from birth, come first in the list)
    const first = within(m)
      .getAllByTestId('period')
      .find((p) => p.dataset.past === undefined);
    const why = need(first && within(first).getByTestId('why'));
    if (!(why instanceof HTMLDetailsElement)) throw new Error('not a details');
    expect(within(why).getByTestId('why-source').textContent).toBe('Parashara, BPHS 48.5');
    expect(why.dataset.print).toBe('closed');
    await userEvent.setup().click(need(why.querySelector('summary')));
    expect(why.open).toBe(true);
    const verse = await within(why).findAllByTestId('why-verse', {}, { timeout: 5000 });
    expect(need(verse[0]).getAttribute('lang')).toBe('sa');
    expect(need(verse[0]).textContent).toMatch(/[ऀ-ॿ]/);
    expect(need(verse[0]).className).toMatch(/font-deva/);
    expect(need(within(why).getAllByTestId('why-translation')[0]).textContent).toMatch(
      /^Our translation: \S/,
    );
    // the reader's note, never the developers' interpretation
    const note = within(why).getByTestId('why-note').textContent;
    expect(note).toMatch(/^Our note: \S/);
    expect(note).not.toMatch(/FactsView|rung|\bmatch\b|OQ-|decision-tables|\.md\b|profile/);
    expect(why.textContent).not.toMatch(/How the verse becomes a rule|Uncertain readings/);
    // e-text locators never reach the reader-facing text
    expect(screen.getByTestId('readings').textContent).not.toMatch(/etext:|raw_etexts|GRETIL/);
  });

  it('glossary terms open an accessible note by keyboard, and the glossary closes the page', async () => {
    show(cases.exact);
    const user = userEvent.setup();
    const summary = within(screen.getByTestId('domain-marriage')).getByTestId('domain-summary');
    const term = need(within(summary).getAllByRole('button')[0]);
    expect(term.getAttribute('aria-expanded')).toBe('false');
    const note = need(document.getElementById(need(term.getAttribute('aria-controls'))));
    expect(note.hidden).toBe(true);
    term.focus();
    await user.keyboard('{Enter}');
    expect(term.getAttribute('aria-expanded')).toBe('true');
    expect(note.hidden).toBe(false);
    expect(note.textContent).toMatch(/[ऀ-ॿ]/); // the Sanskrit/Hindi term
    await user.keyboard('{Escape}');
    expect(term.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(term);
    // Space toggles too; a tap elsewhere closes it
    await user.keyboard(' ');
    expect(term.getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByTestId('readings-disclaimer'));
    expect(term.getAttribute('aria-expanded')).toBe('false');

    const glossary = screen.getByTestId('glossary');
    expect(within(glossary).getByRole('heading', { level: 2 }).textContent).toBe('Glossary');
    const terms = within(glossary)
      .getAllByRole('term')
      .map((t) => t.firstChild?.textContent);
    expect(terms).toContain('Lagna');
    expect(terms).toContain('Navamsa (D9)');
    expect(glossary.textContent).toMatch(/लग्न/);
  });

  it('draft badge: a tooltip says it is not yet reviewed', async () => {
    show(cases.exact);
    const badge = within(screen.getByTestId('domain-marriage')).getByTestId('draft-badge');
    expect(badge.textContent).toBe('Draft reading');
    await userEvent.setup().click(badge);
    const tip = need(document.getElementById(need(badge.getAttribute('aria-controls'))));
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Not yet reviewed by a qualified reader.');
  });

  it('periods: the intro once, then one line per period, as years in a sentence', () => {
    show(cases.exact);
    const periods = within(screen.getByTestId('domain-marriage')).getByTestId('periods');
    expect(within(periods).getAllByTestId('periods-intro')).toHaveLength(1);
    expect(seen(periods).match(/These are periods, not dates of events/g)).toHaveLength(1);
    const lines = within(periods).getAllByTestId('period');
    expect(lines.length).toBeGreaterThan(0);
    expect(seen(need(lines.find((l) => l.dataset.past === undefined)))).toMatch(
      /^Mahadasha of Saturn, 16 Jan 1989 to 17 Jan 2008/,
    );
    // each period has its own Why? with the timing rule's source
    for (const l of lines)
      expect(within(l).getByTestId('why-source').textContent).toMatch(/^Parashara, BPHS \d+\.\d+$/);
    expect(periods.querySelector('time')).toBeNull();
  });

  it("popular block: predict's own text, present or absent, with no web fallback", () => {
    for (const c of [cases.exact, cases.unknown]) {
      cleanup();
      show(c);
      if (!c.reading.ok) throw new Error('no reading');
      const want = c.reading.report.popularBlock.text;
      expect(want.id).toMatch(/^popular\.mangal\.(present|absent)$/);
      expect(seen(screen.getByTestId('popular-text'))).toBe(keepParenWithWord(want.text));
    }
  });

  it('R1b N3: a citation in parentheses never starts a line apart from its word', () => {
    show(cases.exact);
    // the reading paragraphs (summaries, finding lines, the popular block), glossary notes left out
    const paras = [
      ...screen.getAllByTestId('domain-summary'),
      ...screen.getAllByTestId('finding').map((li) => li.querySelector('p')),
      screen.getByTestId('popular-text'),
    ].map((el) => {
      const copy = el?.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('.toggletip-note').forEach((n) => {
        n.remove();
      });
      return copy.textContent;
    });
    expect(paras.join('\n')).toMatch(/\u00a0\(BPHS/);
    expect(paras.filter((x) => x.includes(' ('))).toEqual([]);
  });

  it('uncertain time: the card links the uncertainty panel', () => {
    show(cases.window);
    const card = screen.getByTestId('domain-marriage');
    const link = within(card).getByRole('link', { name: 'See how your birth time affects this' });
    expect(link.getAttribute('href')).toBe('#uncertainty');
    expect(screen.getByTestId('uncertainty').id).toBe('uncertainty');
    // time-sensitive lines carry predict's qualifier
    expect(seen(card)).toMatch(/At another time within your birth-time range/);
  });

  it('unknown time: Not enough data, with the time-needed note', () => {
    show(cases.unknown);
    for (const id of ['domain-marriage', 'domain-personality']) {
      const card = screen.getByTestId(id);
      expect(within(card).getByTestId('verdict').textContent).toBe('Not enough data');
      expect(within(card).getByTestId('verdict').dataset.tone).toBe('unknown');
    }
    const marriage = screen.getByTestId('domain-marriage');
    expect(within(marriage).getByTestId('when-none').textContent).toBe(
      'The good and hard times for married life can only be found from your birth time, so none are shown here.',
    );
    // the technical reason is behind the chevron
    expect(
      within(marriage)
        .getByTestId('why-we-say')
        .contains(within(marriage).getByTestId('periods-none')),
    ).toBe(true);
    expect(within(marriage).getByTestId('periods-none').textContent).toMatch(
      /No periods for marriage matters are read without the birth time/,
    );
  });

  it('a failed reading leaves the chart details and says so', () => {
    render(
      <ReportView
        share={NEHRU_SHARE}
        facts={cases.exact.facts}
        diagnostics={[]}
        reading={{ ok: false, error: 'x' }}
      />,
    );
    expect(screen.getByTestId('readings-failed')).toBeTruthy();
    expect(screen.getByTestId('chart-details')).toBeTruthy();
  });
});

describe('Why? without a record', () => {
  it('says the record could not be loaded', async () => {
    const { Why } = await import('./why');
    render(<Why ruleKey="no.such.rule@1" locator="BPHS 1.1 (etext:x)" />);
    const why = screen.getByTestId('why');
    if (!(why instanceof HTMLDetailsElement)) throw new Error('not a details');
    expect(screen.getByTestId('why-source').textContent).toBe('Parashara, BPHS 1.1');
    await userEvent.setup().click(need(why.querySelector('summary')));
    await waitFor(() => {
      expect(why.textContent).toMatch(/could not be loaded/);
    });
  });
});
