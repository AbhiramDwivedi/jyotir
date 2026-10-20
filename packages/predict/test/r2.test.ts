/**
 * R2: the report reads impact-first (docs/handoff/R2.md). Each domain opens with a plain
 * headline, "What this means for you" (two to four sentences from the deciding findings and the
 * row), and for marriage "When" (the periods in plain words, merged where they read the same);
 * the technical text follows behind a chevron. Charts: the review charts and a seeded sweep of
 * random position charts. Independent checks: the jargon list (STYLE.md section 6) and the
 * report's own technical layer, which each plain sentence must trace back to.
 */
import { GRAHAS, NORTH_INDIAN_V1, SIGNS } from '@jyotir/engine';
import type { IsoDate } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import {
  IMPACT_MAX_SENTENCES,
  WHEN_SHOWN,
  buildReport,
  catalog,
  familyLineOrder,
  renderReportText,
} from '../src/index.js';
import type { AssembledReport, ReportFacts, ReportOptions } from '../src/index.js';
import { JARGON, impactProblems, sentences } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';

function build(facts: ReportFacts, opts: ReportOptions): AssembledReport {
  const r = buildReport(facts, NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const REVIEW = new Map(
  REVIEW_CHARTS.map((c) => [c.id, build(reviewFacts(c.id), reviewOptions(c.id))] as const),
);
const rev = (id: string): AssembledReport => {
  const r = REVIEW.get(id);
  if (!r) throw new Error(id);
  return r;
};

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pos = (r: () => number): string =>
  `${SIGNS[Math.floor(r() * 12)] ?? 'Aries'} ${(r() * 29.9).toFixed(2)}`;
function randomChart(r: () => number): PositionSpec {
  const planets = Object.fromEntries(
    GRAHAS.filter((g) => g !== 'Ketu').map((g) => [g, pos(r)]),
  ) as PositionSpec['planets'];
  const year = 1900 + Math.floor(r() * 120);
  return {
    ...(r() < 0.9 ? { lagna: pos(r) } : {}),
    planets,
    birth: `${String(year)}-0${String(1 + Math.floor(r() * 9))}-15T06:00:00Z`,
  };
}
const GENDERS = ['male', 'female', 'unspecified'] as const;
const SWEEP: readonly AssembledReport[] = (() => {
  const r = rng(20261022);
  return Array.from({ length: 200 }, (_, i) =>
    build(positionsChart(randomChart(r)), {
      asOf: `${String(1930 + (i % 90))}-01-01` as IsoDate,
      gender: GENDERS[i % 3] ?? 'unspecified',
    }),
  );
})();
const ALL: readonly AssembledReport[] = [...REVIEW.values(), ...SWEEP];
const cat = catalog('en');

describe('R2 headline: the state in plain words', () => {
  it('every domain has a plain headline, one per state', () => {
    const byState = new Map<string, string>();
    for (const r of ALL)
      for (const d of r.domains) {
        expect(impactProblems(d.headline.text), d.headline.text).toEqual([]);
        const prior = byState.get(d.state);
        if (prior) expect(d.headline.text).toBe(prior);
        byState.set(d.state, d.headline.text);
      }
    expect(byState.get('mixed')).toBe('Some real support, some strain');
    expect(new Set(byState.values()).size).toBe(byState.size);
  });
});

describe('R2 "What this means for you"', () => {
  it('two to four plain sentences per domain, the row line last', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const text = d.impact.map((i) => i.text.text).join(' ');
        const n = sentences(text).length;
        expect(n, text).toBeGreaterThanOrEqual(2);
        expect(n, text).toBeLessThanOrEqual(IMPACT_MAX_SENTENCES);
        expect(impactProblems(text), text).toEqual([]);
        expect(d.impact[d.impact.length - 1]?.side).toBe('overall');
        expect(d.impact[d.impact.length - 1]?.from).toEqual([d.decisionRow]);
      }
  });

  it('each sentence traces to a deciding finding on the same side, or to the row', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const deciding = d.families.flatMap((f) =>
          familyLineOrder(f).deciding.filter((l) => l.role === 'counted'),
        );
        for (const i of d.impact) {
          if (i.side === 'overall') continue;
          for (const k of i.from) {
            const l = deciding.find((x) => x.ruleKey === k && x.match.direction === i.side);
            expect(l, `${k} ${i.side} in ${d.domain}`).toBeDefined();
          }
          const entry = cat.entries.get(`rule.${i.from[0] ?? ''}`);
          expect(entry?.impact, i.from[0]).toBeTruthy();
        }
      }
  });

  it('what helps comes first, then what needs care; with findings on both sides both are said', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const sides = d.impact.map((i) => i.side);
        const firstA = sides.indexOf('afflicts');
        if (firstA >= 0) expect(sides.slice(firstA)).not.toContain('supports');
        const counted = d.families
          .flatMap((f) => familyLineOrder(f).deciding)
          .filter((l) => l.role === 'counted');
        const has = (dir: string) => counted.some((l) => l.match.direction === dir);
        if (has('supports')) expect(sides, d.domain).toContain('supports');
        if (has('afflicts')) expect(sides, d.domain).toContain('afflicts');
      }
  });

  it('a sentence is said once however many findings give it (Nehru: two seventh lords)', () => {
    const m = rev('nehru').domains.find((d) => d.domain === 'marriage');
    const care = m?.impact.filter((i) => i.side === 'afflicts') ?? [];
    expect(care).toHaveLength(1);
    expect(care[0]?.text.text).toBe(
      'Married life may ask for more patience and support from both of you.',
    );
    expect(care[0]?.from).toEqual(['marriage.bhavesh.7th-lord-debilitated-or-enemy@1']);
    for (const r of ALL)
      for (const d of r.domains) {
        const texts = d.impact.map((i) => i.text.text);
        expect(new Set(texts).size).toBe(texts.length);
      }
  });

  it('a finding that depends on the birth time says so: each, or once for all', () => {
    const LEAD = 'Each of these points depends on your exact birth time.';
    let leads = 0;
    let prefixed = 0;
    for (const r of ALL)
      for (const d of r.domains) {
        const counted = d.families
          .flatMap((f) => familyLineOrder(f).deciding)
          .filter((l) => l.role === 'counted');
        const unsure = (i: (typeof d.impact)[number]) =>
          i.side !== 'overall' &&
          i.from.every((k) =>
            counted
              .filter((l) => l.ruleKey === k && l.match.direction === i.side)
              .every((l) => l.certainty === 'time-sensitive'),
          );
        const findings = d.impact.filter((i) => i.side !== 'overall');
        const hasLead = d.impact[0]?.text.text === LEAD;
        if (hasLead) {
          leads++;
          expect(findings.length).toBeGreaterThanOrEqual(2);
          for (const i of findings) expect(unsure(i)).toBe(true);
        }
        for (const i of findings) {
          const says = i.text.text.startsWith('Depending on your exact birth time, ');
          if (says) prefixed++;
          expect(says, i.text.text).toBe(unsure(i) && !hasLead);
        }
      }
    // synthetic-a-window: every deciding finding of both domains holds over part of the window
    for (const d of rev('synthetic-a-window').domains) expect(d.impact[0]?.text.text).toBe(LEAD);
    expect(leads).toBeGreaterThan(0);
    expect(prefixed + leads).toBeGreaterThan(0);
  });
});

describe('R2 "When": the periods in plain words', () => {
  it('every period is in exactly one plain line, and a merged line reads one way', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        const idx = t.when.flatMap((w) => w.periods).sort((a, b) => a - b);
        expect(idx).toEqual(t.lines.map((_, i) => i));
        for (const w of t.when) {
          for (const i of w.periods) {
            const l = t.lines[i];
            expect(l?.window.direction).toBe(w.direction);
            expect(Date.parse(l?.window.startUtc ?? '')).toBeGreaterThanOrEqual(
              Date.parse(w.startUtc),
            );
            expect(Date.parse(l?.window.endUtc ?? '')).toBeLessThanOrEqual(Date.parse(w.endUtc));
          }
          expect(impactProblems(w.text.text), w.text.text).toEqual([]);
        }
      }
  });

  it('the current lines and the next ones show, at most three; nothing earlier than shown hides', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        const shown = t.when.filter((w) => w.shown);
        const current = t.when.filter((w) => w.current);
        for (const c of current) expect(c.shown).toBe(true);
        expect(shown.length).toBeLessThanOrEqual(Math.max(WHEN_SHOWN, current.length));
        if (t.when.length > 0) expect(shown.length).toBeGreaterThan(0);
        if (t.when.length >= WHEN_SHOWN) expect(shown.length).toBeGreaterThanOrEqual(WHEN_SHOWN);
        const lastShown = Math.max(...shown.map((w) => Date.parse(w.startUtc)));
        for (const w of t.when.filter((x) => !x.shown))
          expect(Date.parse(w.startUtc)).toBeGreaterThan(lastShown);
      }
  });

  it('two lines in a row read the same only when a year or more lies between them', () => {
    const y = (iso: string) => new Date(iso).getUTCFullYear();
    let merged = 0;
    for (const r of ALL)
      for (const t of r.timing)
        t.when.forEach((w, i) => {
          if (w.periods.length > 1) merged++;
          const prev = t.when[i - 1];
          if (!prev || w.within || prev.within) return;
          if (prev.direction === w.direction) expect(y(w.startUtc)).toBeGreaterThan(y(prev.endUtc));
        });
    expect(merged).toBeGreaterThan(0);
  });

  it('synthetic-b: the Mercury and Venus antardashas of the Sun, 2041 to 2043, are one line', () => {
    const t = rev('synthetic-b').timing[0];
    const w = t?.when.find((x) => x.text.text.startsWith('2041 to 2043'));
    expect(w?.text.text).toBe(
      '2041 to 2043: a stretch that asks for more patience in marriage matters.',
    );
    expect(w?.periods.map((i) => t?.lines[i]?.window.period.lord)).toEqual(['Mercury', 'Venus']);
  });

  it('Nehru: the Venus antardasha of 1912 is part of the Venus mahadasha line', () => {
    const t = rev('nehru').timing[0];
    expect(t?.when.filter((w) => w.shown).map((w) => w.text.text)).toEqual([
      '1909 to 1911 (current): a stretch that asks for more patience in marriage matters.',
      '1912 to 1932: a stretch with both support and strain for marriage matters.',
      '1924 to 1928 (inside the stretch above): a stretch that asks for more patience in marriage matters.',
    ]);
    const venus = t?.when.find((w) => w.text.text.startsWith('1912 to 1932'));
    expect(venus?.periods.map((i) => t?.lines[i]?.window.period.level)).toEqual(['MD', 'AD']);
  });

  it('no birth time: one plain line says the times need it', () => {
    const none = ALL.flatMap((r) => r.timing).filter((t) => t.none);
    expect(none.length).toBeGreaterThan(0);
    for (const t of none) {
      expect(t.whenNone, t.none?.id).toBeDefined();
      expect(impactProblems(t.whenNone?.text ?? ''), t.whenNone?.text).toEqual([]);
    }
  });
});

describe('R2 popular block: a plain sentence first', () => {
  it('says the classical result and the popular one, without jargon', () => {
    for (const r of ALL) {
      const p = r.popularBlock;
      expect(impactProblems(p.impact.text), p.impact.text).toEqual([]);
      expect(p.impact.text).toMatch(/mangal dosha/);
      if (p.mangal.present) expect(p.impact.text).toMatch(/popular method/);
    }
    expect(rev('nehru').popularBlock.impact.text).toBe(
      'By the classical rule you do not have mangal dosha. The popular method, which counts from three points, says you do; most charts have it that way.',
    );
  });
});

describe('R2 renderReportText: impact first, technical text after the chevron', () => {
  const beforeChevrons = (text: string): string[] =>
    text
      .split(/\n(?=## )/)
      .filter((s) => s.startsWith('## '))
      .map((s) => s.split('\n▸ ')[0] ?? '');

  it('each section before its first chevron has no jargon and no citation', () => {
    for (const r of ALL)
      for (const part of beforeChevrons(renderReportText(r))) {
        const body = part.split('\n').slice(1).join('\n');
        expect(JARGON.exec(body)?.[0], body).toBeUndefined();
        expect(body).not.toMatch(/BPHS|Brihat Jataka|\d+\.\d+/);
      }
  });

  it('the technical text is all still there, behind the chevrons', () => {
    for (const r of ALL) {
      const text = renderReportText(r);
      for (const d of r.domains) {
        expect(text).toContain(d.summary.text);
        for (const f of d.families) for (const l of f.lines) expect(text).toContain(l.text.text);
      }
      for (const t of r.timing) for (const l of t.lines) expect(text).toContain(l.why.text);
      expect(text).toContain(r.popularBlock.text.text);
      expect(text.indexOf(r.popularBlock.impact.text)).toBeLessThan(
        text.indexOf(r.popularBlock.text.text),
      );
    }
  });
});
