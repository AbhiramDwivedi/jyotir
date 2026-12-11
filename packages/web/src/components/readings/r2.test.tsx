// @vitest-environment jsdom
/**
 * R2: the report reads impact first. The plain layer (headline, "What this means for you",
 * "When", the popular block's first sentence) sits outside any <details>; everything technical
 * (family findings with their citations, Why? panels, the summary, the period reasons) sits
 * inside a closed chevron.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ReadingResult } from '../../lib/engine-client';
import type { ShareV1 } from '../../lib/share-link';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { CITATION, JARGON } from '../../test/jargon';
import { readingFor } from '../../worker/reading';
import { ReportView } from '../report/report-view';
import type { FullFacts } from '@jyotir/predict/src/api';

afterEach(cleanup);

let facts: FullFacts;
let reading: ReadingResult;
beforeAll(async () => {
  facts = await computeFixture(NEHRU_SHARE);
  reading = readingFor(facts, { asOf: NEHRU_SHARE.asOf as never, gender: NEHRU_SHARE.gender });
}, 60_000);

const show = () =>
  render(<ReportView share={NEHRU_SHARE} facts={facts} diagnostics={[]} reading={reading} />);

/** The text a reader sees before opening anything: closed <details> keep only their summary. */
function visibleText(el: Element): string {
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('[hidden]').forEach((n) => {
    n.remove();
  });
  c.querySelectorAll('details:not([open])').forEach((d) => {
    for (const child of [...d.children]) if (child.tagName !== 'SUMMARY') child.remove();
  });
  return c.textContent;
}

const closedChevron = (el: Element): HTMLDetailsElement | null => {
  const d = el.closest('details.chevron');
  return d instanceof HTMLDetailsElement && !d.open ? d : null;
};

describe('R2: impact first, the technical text behind closed chevrons', () => {
  it('the plain layer is outside every <details>', () => {
    show();
    for (const id of ['domain-marriage', 'domain-personality']) {
      const card = screen.getByTestId(id);
      for (const tid of ['domain-headline', 'domain-impact'])
        expect(within(card).getByTestId(tid).closest('details'), `${id} ${tid}`).toBeNull();
    }
    const m = screen.getByTestId('domain-marriage');
    expect(within(m).getByTestId('domain-headline').textContent).toBe(
      'Married life may need some extra care',
    );
    const lines = within(within(m).getByTestId('when')).getAllByTestId('when-line');
    // each marriage line (plain language, STYLE.md section 6): the years, then what the time is
    // like and what helps, with no period or planet name
    const gist = (s: string): string =>
      `${s.split(': ')[0] ?? ''}: ${/^[^:]+: ([^.]+)\./.exec(s)?.[1] ?? ''}`;
    // the running mahadasha is folded into the Now line; its antardasha says it is part of it,
    // and a later line of the same kind is said short (user feedback, 2026-11)
    expect(lines.filter((l) => l.dataset.quiet !== 'true').map((l) => gist(l.textContent))).toEqual(
      [
        '1995 to 1999 (part of the time above): a time of ups and downs for married life',
        '2011 to 2014: another time of ups and downs',
      ],
    );
    // the years between them that no period bears on are said plainly, muted (user feedback,
    // 2026-11: the list left gaps)
    const quiet = lines.filter((l) => l.dataset.quiet === 'true');
    expect(quiet.length).toBeGreaterThan(0);
    for (const q of quiet) {
      expect(q.textContent).toMatch(/^\d{4} to \d{4}: an ordinary time for married life/);
      expect(q.className).toContain('text-muted-foreground');
    }
    for (const l of lines) expect(l.closest('details')).toBeNull();
    expect(screen.getByTestId('popular-impact').closest('details')).toBeNull();
    expect(screen.getByTestId('popular-impact').textContent).toMatch(
      /^By the classical rule you do not have mangal dosha,/,
    );
  });

  it('every finding, summary, Why? and period reason is inside a closed chevron', () => {
    show();
    const readings = screen.getByTestId('readings');
    const technical = [
      ...within(readings).getAllByTestId('family'),
      ...within(readings).getAllByTestId('finding'),
      ...within(readings).getAllByTestId('why'),
      ...within(readings).getAllByTestId('domain-summary'),
      ...within(readings).getAllByTestId('period'),
      ...within(readings).queryAllByTestId('period-now'),
      ...within(readings).getAllByTestId('periods-intro'),
      screen.getByTestId('popular-text'),
    ];
    expect(technical.length).toBeGreaterThan(10);
    for (const el of technical) expect(closedChevron(el), el.textContent).not.toBeNull();
    // any later plain lines wait behind the periods chevron
    for (const later of screen.queryAllByTestId('when-later'))
      expect(closedChevron(later)).not.toBeNull();
    // and the chevrons are named for what they hold
    const summaries = [...readings.querySelectorAll('details.chevron > summary')].map(
      (s) => s.textContent,
    );
    // (each domain card brings its own; the marriage card's are pinned exactly)
    expect(new Set(summaries)).toEqual(
      new Set(['All periods and their reasons', 'Why we say this', 'How this is worked out']),
    );
    const marriage = screen.getByTestId('domain-marriage');
    expect(
      [...marriage.querySelectorAll('details.chevron > summary')].map((s) => s.textContent),
    ).toEqual(['All periods and their reasons', 'Why we say this']);
    // one for the mangal block, and one for the career card's popular away-from-home block
    const popular = [...readings.querySelectorAll('details.chevron > summary')].filter(
      (s) => s.textContent === 'How this is worked out',
    );
    expect(popular.filter((s) => !s.closest('[data-testid="pravasa-popular"]'))).toHaveLength(1);
    expect(popular.length).toBe(1 + screen.queryAllByTestId('pravasa-popular').length);
  });

  it('the periods chevron lists the earlier periods first, under their own heading', () => {
    show();
    const m = screen.getByTestId('domain-marriage');
    const chevron = within(m).getByTestId('periods');
    const earlier = within(chevron).getByTestId('when-earlier');
    expect(closedChevron(earlier)).not.toBeNull();
    expect(earlier.previousElementSibling?.textContent).toBe('Earlier periods');
    const lines = within(earlier).getAllByTestId('when-line');
    expect(lines.length).toBeGreaterThan(0);
    const asOfYear = Number(NEHRU_SHARE.asOf.slice(0, 4));
    for (const l of lines) {
      expect(l.textContent).not.toMatch(/current/);
      const years = (l.textContent.split(':')[0] ?? '').match(/\d{4}/g) ?? [];
      expect(Number(years[years.length - 1])).toBeLessThanOrEqual(asOfYear);
    }
    // the earlier list comes before the later lines and the reasoned list
    const later = within(chevron).queryByTestId('when-later');
    if (later)
      expect(
        earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    const periods = within(chevron).getAllByTestId('period');
    expect(periods.some((p) => p.dataset.past === 'true')).toBe(true);
    expect(periods.some((p) => p.dataset.past === undefined)).toBe(true);
  });

  it('what a reader sees before opening anything has no technical word and no citation', () => {
    show();
    const readings = screen.getByTestId('readings');
    // the "Now:" line and the When lines are the plain lines that name the mahadasha and
    // antardasha (the user's length decision, 2026-11)
    const now = [
      ...within(readings).getAllByTestId('when-now'),
      ...within(readings).getAllByTestId('when-line'),
    ];
    for (const n of now) {
      const plain = n.textContent.replace(/\b(mahadasha|antardasha)\b/g, 'period');
      expect(JARGON.exec(plain)?.[0], plain).toBeUndefined();
    }
    const c = readings.cloneNode(true) as Element;
    // "In your chart" and "Period now" name placements, yogas and verses on purpose (grounds.ts)
    c.querySelectorAll(
      '[data-testid="when-now"], [data-testid="when-line"], [data-testid="domain-grounds"]',
    ).forEach((n) => {
      n.remove();
    });
    const text = visibleText(c);
    expect(text).toMatch(/What this means for you/);
    expect(JARGON.exec(text)?.[0]).toBeUndefined();
    expect(CITATION.exec(text)?.[0]).toBeUndefined();
    // the technical text is all there once opened
    const all = screen.getByTestId('readings').textContent;
    expect(all).toMatch(/lord of the seventh house/);
    expect(all).toMatch(/\(BPHS 18\.5\)/);
  });

  it('"When" opens with the running periods; a neutral one is muted, its reason in the chevron', () => {
    show();
    const now = screen.getAllByTestId('when-now');
    // every card with periods has one, before the other plain lines and outside any chevron
    expect(now.length).toBeGreaterThan(0);
    for (const n of now) {
      expect(n.closest('details')).toBeNull();
      // a plain-language domain (PLAIN_DOMAINS in predict's test/lint.ts) names no period
      expect(n.textContent).toMatch(
        /^(Now: the mahadasha of .+, which began .+ before 14 Nov 1989 and runs until .+ Within it, the antardasha of |Right now, until [^:]+: )/,
      );
      const when = n.parentElement?.querySelector('[data-testid="when"]');
      if (when)
        expect(n.compareDocumentPosition(when) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    const neutral = now.filter((n) => n.dataset.neutral === 'true');
    expect(neutral.length).toBeGreaterThan(0);
    for (const n of neutral) {
      expect(n.className).toMatch(/text-muted-foreground/);
      expect(n.textContent).toMatch(/Neither period bears specially on |an ordinary time for /);
      const reason = n.closest('section')?.querySelector('[data-testid="period-now"]');
      expect(reason?.textContent).toMatch(/^Antardasha of .*\(BPHS 48\.\d\)\.$/);
      if (reason) expect(closedChevron(reason)).not.toBeNull();
    }
  });

  it('the away-from-home reasons carry glossary terms, listed in the glossary', () => {
    show();
    const reasons = screen.getByTestId('pravasa-reasons');
    const terms = within(reasons).queryAllByTestId(/^term-glossary\./);
    expect(terms.length).toBeGreaterThan(0);
    const ids = new Set(terms.map((el) => el.getAttribute('data-testid')?.replace(/^term-/, '')));
    if (!reading.ok) throw new Error('no reading');
    const listed = reading.glossary.map((g) => g.id);
    for (const id of ids) expect(listed, id).toContain(id);
  });

  it('a chevron opens from its summary, by click or keyboard', async () => {
    show();
    const user = userEvent.setup();
    const why = within(screen.getByTestId('domain-marriage')).getByTestId('why-we-say');
    if (!(why instanceof HTMLDetailsElement)) throw new Error('not a details');
    expect(why.open).toBe(false);
    const summary = why.querySelector('summary');
    if (!summary) throw new Error('no summary');
    await user.click(summary);
    expect(why.open).toBe(true);
    expect(within(why).getAllByTestId('finding').length).toBeGreaterThan(0);
    summary.focus();
    expect(document.activeElement).toBe(summary);
  });
});

describe('R2 review fixes: a family state that depends on the birth time', () => {
  // synthetic-a-window of the predict review set: Delhi 1996-07-04 05:36 IST, +-120 min
  const WINDOW: ShareV1 = {
    gender: 'female',
    localDate: '1996-07-04',
    localTime: '05:36',
    timeAccuracy: { plusMinusMin: 120 },
    lat: 28.6519,
    lon: 77.2314,
    tz: 'Asia/Kolkata',
    offsetOverride: 19_800,
    asOf: '2026-10-20',
  };

  it('shows the states at each birth time inside the closed chevron', async () => {
    const f = await computeFixture(WINDOW);
    const r = readingFor(f, { asOf: WINDOW.asOf as never, gender: WINDOW.gender });
    render(<ReportView share={WINDOW} facts={f} diagnostics={[]} reading={r} />);
    const fams = within(screen.getByTestId('domain-marriage'))
      .getAllByTestId('family')
      .filter((x) => x.textContent.includes('Depends on your exact birth time'));
    expect(fams.length).toBeGreaterThan(0);
    for (const fam of fams) {
      const note = within(fam).getByTestId('state-note');
      expect(note.textContent).toMatch(
        /^At the time you gave: [a-z ]+\. At another time within your birth-time range: [a-z ]+\.$/,
      );
      expect(closedChevron(note)).not.toBeNull();
    }
  }, 60_000);
});
