/**
 * "In your chart" and "Period now" (src/report/grounds.ts): the placements, yogas and periods
 * behind each verdict, named where the reader sees them. Pinned on the Tendulkar review chart
 * (Virgo lagna; Mercury, lord of the 1st and 10th, debilitated in the 7th; the Sun exalted in the
 * 8th; Jupiter mahadasha with its Moon antardasha at asOf 2026-10-20) and, for a lord of two
 * houses, on the M. Gandhi review chart, then held as properties over every review chart.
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

describe('Tendulkar: the chart behind each verdict', () => {
  const r = report('tendulkar');

  it('career names the 10th lord, the planet in the 10th, the exalted Sun and the yogas', () => {
    const g = domain(r, 'career').grounds?.text ?? '';
    expect(g).toMatch(
      /^In your chart: Mercury rules your 10th house \(work and standing\) and sits in your 7th, debilitated; Ketu sits in your 10th;/,
    );
    expect(g).toContain('the Sun, karaka of work, is exalted in your 8th');
    expect(g).toContain('Vimala yoga: the Sun in your 8th (Phaladipika ch. 6)');
  });

  it('the period now names the mahadasha and antardasha and ties Jupiter to work', () => {
    const d = domain(r, 'career').driver?.text ?? '';
    expect(d).toMatch(
      /^Period now: Jupiter mahadasha until 8 Dec 2030, with its Moon antardasha until 9 Aug 2027\./,
    );
    expect(d).toContain('Jupiter is karaka of work and forms Raja yoga');
  });

  it('each topic has its own headline', () => {
    const heads = r.domains.map((d) => d.headline.text);
    expect(new Set(heads).size).toBe(heads.length);
    expect(domain(r, 'wealth').headline.text).toBe('Money has its good and tight years');
  });
});

describe('M. Gandhi: a lord of two domain houses', () => {
  it('is named once', () => {
    const g = domain(report('m-gandhi'), 'education').grounds?.text ?? '';
    expect(g).toContain('Saturn rules your 4th and 5th houses (schooling and learning)');
    expect(g.match(/Saturn rules/g)).toHaveLength(1);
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
