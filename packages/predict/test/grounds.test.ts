/**
 * "In your chart" and "Period now" (src/report/grounds.ts): the placements, yogas and periods
 * behind each verdict, named where the reader sees them. Pinned on the Gorakhpur 1982 chart
 * (Libra lagna; the Moon in Cancer in the 10th, the Sun in Leo in the 11th, Jupiter in the 1st,
 * Gajakesari; Moon mahadasha with its Venus antardasha at asOf 2026-12-11), then held as
 * properties over every review chart.
 */
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { buildReport } from '../src/index.js';
import type { AssembledReport, DomainReport } from '../src/report/build.js';
import { nth } from '../src/report/grounds.js';
import { HEALTH_FORBIDDEN } from './health-forbidden.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';

const report = (id: string): AssembledReport => {
  const r = buildReport(reviewFacts(id), NORTH_INDIAN_V1, 'en', reviewOptions(id));
  if (!r.ok) throw new Error(id);
  return r.value;
};
const domain = (r: AssembledReport, d: string): DomainReport => {
  const x = r.domains.find((y) => y.domain === d);
  if (!x) throw new Error(d);
  return x;
};

describe('nth', () => {
  it('writes ordinals as figures', () => {
    expect([1, 2, 3, 4, 10, 11, 12].map(nth)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '10th',
      '11th',
      '12th',
    ]);
  });
});

describe('Gorakhpur 1982: the chart behind each verdict', () => {
  const r = report('gorakhpur-1982');

  it('career names the 10th lord in its own sign there, the Sun in its own sign and Gajakesari', () => {
    const g = domain(r, 'career').grounds?.text ?? '';
    expect(g).toMatch(
      /^In your chart: The Moon rules your 10th house \(work and standing\) and sits there, in its own sign;/,
    );
    expect(g).toContain('the Sun, karaka of work, is in its own sign in your 11th');
    expect(g).toContain(
      'Gajakesari yoga: the Moon in your 10th and Jupiter in your 1st (Phaladipika ch. 6)',
    );
  });

  it('the period now names the mahadasha and antardasha and ties the Moon to the 10th', () => {
    const d = domain(r, 'career').driver?.text ?? '';
    expect(d).toMatch(
      /^Period now: Moon mahadasha until 4 Jun 2028, with its Venus antardasha until 4 Dec 2027\./,
    );
    expect(d).toContain('The Moon rules your 10th, sits in your 10th and forms Gajakesari yoga.');
  });

  it('a lord ruling two domain houses is named once', () => {
    const g = domain(r, 'education').grounds?.text ?? '';
    expect(g).toContain('Saturn rules your 4th and 5th houses (schooling and learning)');
    expect(g.match(/Saturn rules/g)).toHaveLength(1);
  });

  it('each topic has its own headline', () => {
    const heads = r.domains.map((d) => d.headline.text);
    expect(new Set(heads).size).toBe(heads.length);
    expect(domain(r, 'wealth').headline.text).toBe('Money is likely to go fairly well');
  });
});

describe('every review chart', () => {
  const all = REVIEW_CHARTS.map((c) => [c.id, report(c.id)] as const);

  it.each(all)('%s: every domain with the birth time names its placements', (_id, r) => {
    for (const d of r.domains) {
      const g = d.grounds?.text;
      expect(g, d.domain).toMatch(/^In your chart: .+\.$/);
      // a yoga is never named without the verse it comes from
      for (const m of g?.matchAll(/(\w[\w ()-]*yoga[^:;]*): [^;]+/gi) ?? [])
        expect(m[0], d.domain).toMatch(/\((BPHS|Phaladipika|Brihat Jataka) [^)]+\)/);
    }
  });

  it.each(all)('%s: health never names the 8th house', (_id, r) => {
    const h = domain(r, 'health');
    for (const t of [h.grounds, h.driver]) if (t) expect(HEALTH_FORBIDDEN.exec(t.text)).toBeNull();
  });
});
