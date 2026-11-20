/**
 * The career card's "away from home" block (decision-tables.md section 11.7): a short plain
 * paragraph when a natal rule fires, its own When lines for the periods that bring time away,
 * the findings with their verses behind the chevron, and a separate popular-tradition block for
 * foreign travel. It never changes the career verdict, and its When lines get no easing clause.
 */
import type { Graha, Period } from '@jyotir/engine';
import { pravasaNatal, pravasaPeriodHits, pravasaPopular } from '../pravasa/index.js';
import type { PravasaHit, PravasaState, PravasaTone, PopularPravasaId } from '../pravasa/index.js';
import type { FactsView } from '../types.js';
import type { Catalog, Text } from './content.js';
import { render, renderImpact } from './content.js';

/** One plain When line of the block: merged periods of one tone. */
export interface PravasaWhenLine {
  readonly text: Text;
  readonly startUtc: string;
  readonly endUtc: string;
  readonly tone: PravasaTone;
  /** Running at asOf. */
  readonly current: boolean;
  /** Over by asOf. */
  readonly past: boolean;
  /** Shown before the chevron: the current lines and the next ones, at most `shownMax`. */
  readonly shown: boolean;
  /** Technical layer: why each period of the line counts, with its verse. */
  readonly reasons: readonly Text[];
}

export interface PravasaPopularBlock {
  readonly label: Text;
  /** Plain: one line per popular reading that applies, each saying it is popular tradition. */
  readonly impact: readonly Text[];
  /** Technical: what each reading claims and its classical status. */
  readonly findings: readonly Text[];
}

export interface PravasaReport {
  readonly label: Text;
  readonly state: PravasaState;
  /** PRV-00, PRV-01, PRV-02 or PRV-97. */
  readonly row: string;
  /** Plain paragraph; absent unless a natal rule fires. */
  readonly impact?: Text;
  /** Technical: the fired natal rules, each with its verse. */
  readonly findings: readonly Text[];
  /** Plain lead of the When lines; absent when there are none. */
  readonly whenLead?: Text;
  readonly when: readonly PravasaWhenLine[];
  /** Absent when no popular reading applies. */
  readonly popular?: PravasaPopularBlock;
}

export interface PravasaDates {
  readonly asOfMs: number;
  readonly horizonMs: number;
  readonly shownMax: number;
  /** whenRange of build.ts, bound to the chart's zone. */
  readonly range: (
    startIso: string,
    endIso: string,
    exact: boolean,
  ) => { start: string; end: string };
}

const grahaName = (g: string): string => (g === 'Sun' || g === 'Moon' ? `the ${g}` : g);
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const ORD = [
  '',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
];

const DAY_MS = 86_400_000;
const TONE_ORDER: readonly PravasaTone[] = ['supports', 'neutral', 'caution'];

interface Item {
  startMs: number;
  endMs: number;
  startUtc: string;
  endUtc: string;
  tone: PravasaTone;
  approx: boolean;
  reasons: Text[];
}

/** The technical reason of one hit for one period. */
function reason(cat: Catalog, hit: PravasaHit, p: Period, years: string): Text {
  const Lord = cap(grahaName(p.lord));
  const level = p.level === 'MD' ? 'MD' : 'AD';
  const parent = p.parentLords[0];
  const base = {
    level,
    lord: grahaName(p.lord),
    Lord,
    years,
    parentName: parent === undefined ? '' : grahaName(parent),
  };
  if (hit.rule === 'dasha-of-indicator')
    return render(cat, 'pravasa.why.indicator', {
      ...base,
      house: ORD[hit.lordOf ?? 0] ?? '',
      tone: hit.tone,
    });
  if (hit.rule === 'mahadasha-of-graha') return render(cat, `pravasa.why.md.${hit.row}`, base);
  return render(cat, `pravasa.why.ad.${hit.row}`, base);
}

/** Build the block for one chart at the stated birth instant. */
export function pravasaReport(
  cat: Catalog,
  view: FactsView,
  periods: readonly Period[],
  dates: PravasaDates,
): PravasaReport {
  const natal = pravasaNatal(view);
  const label = render(cat, 'pravasa.label');
  const findings = natal.findings.map((f) =>
    render(cat, `pravasa.finding.${f.id}`, {
      Lord: f.lord === undefined ? '' : cap(grahaName(f.lord)),
      grahas: listOf(f.grahas.map(grahaName)),
    }),
  );
  const fired = natal.state === 'supports' || natal.state === 'neutral';
  const impact = fired ? renderImpact(cat, 'pravasa.row', { state: natal.state }) : undefined;

  const items: Item[] = [];
  for (const p of periods) {
    if (p.level === 'PD') continue;
    const hits = pravasaPeriodHits(view, p, natal);
    if (hits.length === 0) continue;
    const startUtc = p.start.earliest;
    const endUtc = p.end.latest;
    const startMs = Date.parse(startUtc);
    const endMs = Date.parse(endUtc);
    if (startMs > dates.horizonMs) continue;
    const approx = p.start.earliest !== p.start.latest || p.end.earliest !== p.end.latest;
    const r = dates.range(startUtc, endUtc, !approx);
    const years = r.start === r.end ? r.start : `${r.start} to ${r.end}`;
    for (const tone of TONE_ORDER) {
      const mine = hits.filter((h) => h.tone === tone);
      if (mine.length === 0) continue;
      items.push({
        startMs,
        endMs,
        startUtc,
        endUtc,
        tone,
        approx,
        reasons: mine.map((h) => reason(cat, h, p, years)),
      });
    }
  }
  const when = mergeLines(cat, items, dates);
  const popular = popularBlock(cat, pravasaPopular(view));
  return {
    label,
    state: natal.state,
    row: natal.row,
    ...(impact ? { impact } : {}),
    findings,
    ...(when.some((w) => w.shown)
      ? { whenLead: renderImpact(cat, 'pravasa.timeLead') }
      : when.length > 0
        ? { whenLead: renderImpact(cat, 'pravasa.timePast') }
        : {}),
    when,
    ...(popular ? { popular } : {}),
  };
}

/** Merge same-tone periods that nest or follow straight on, then mark current, past, shown. */
function mergeLines(cat: Catalog, items: readonly Item[], dates: PravasaDates): PravasaWhenLine[] {
  const sorted = [...items].sort(
    (a, b) =>
      a.startMs - b.startMs ||
      b.endMs - a.endMs ||
      TONE_ORDER.indexOf(a.tone) - TONE_ORDER.indexOf(b.tone),
  );
  const merged: Item[] = [];
  // Toned periods first, so a neutral period of the same span finds the line it falls in.
  const ordered = [
    ...sorted.filter((i) => i.tone !== 'neutral'),
    ...sorted.filter((i) => i.tone === 'neutral'),
  ];
  for (const it of ordered) {
    // Same tone: overlapping or adjacent periods join. A neutral period that lies wholly inside
    // a line of another tone joins it too, so the reader never sees two lines for one span.
    const into =
      merged.find((m) => m.tone === it.tone && it.startMs <= m.endMs + DAY_MS) ??
      (it.tone === 'neutral'
        ? merged.find((m) => it.startMs >= m.startMs && it.endMs <= m.endMs)
        : undefined);
    if (into) {
      if (it.endMs > into.endMs) {
        into.endMs = it.endMs;
        into.endUtc = it.endUtc;
      }
      into.approx ||= it.approx;
      into.reasons.push(...it.reasons);
    } else merged.push({ ...it, reasons: [...it.reasons] });
  }
  merged.sort((a, b) => a.startMs - b.startMs || b.endMs - a.endMs);
  let shown = 0;
  return merged.map((m) => {
    const past = m.endMs <= dates.asOfMs;
    const current = !past && m.startMs <= dates.asOfMs;
    const isShown = !past && shown < dates.shownMax;
    if (isShown) shown += 1;
    const r = dates.range(m.startUtc, m.endUtc, !m.approx);
    const text = renderImpact(cat, 'pravasa.when', {
      tone: m.tone,
      single: r.start === r.end ? 'yes' : 'no',
      start: r.start,
      end: r.end,
      current: current ? 'yes' : 'no',
      approx: m.approx ? 'yes' : 'no',
    });
    return {
      text,
      startUtc: m.startUtc,
      endUtc: m.endUtc,
      tone: m.tone,
      current,
      past,
      shown: isShown,
      reasons: m.reasons,
    };
  });
}

function popularBlock(
  cat: Catalog,
  ids: readonly PopularPravasaId[],
): PravasaPopularBlock | undefined {
  if (ids.length === 0) return undefined;
  return {
    label: render(cat, 'pravasa.popular.label'),
    impact: ids.map((id) => renderImpact(cat, `pravasa.popular.${id}`)),
    findings: ids.map((id) => render(cat, `pravasa.popular.${id}`)),
  };
}

function listOf(xs: readonly string[]): string {
  if (xs.length <= 1) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1] ?? ''}`;
}

/** For tests: the graha a mahadasha row names. */
export const PRAVASA_MD_ROWS: readonly Graha[] = ['Sun', 'Mars', 'Rahu', 'Mercury', 'Ketu'];
