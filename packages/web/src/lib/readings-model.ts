/**
 * Pure view model for the readings (M4b): verdict tones, how a family's lines split into
 * deciding lines and 'More detail', the reader-facing source of a finding, and where the
 * glossary terms sit in a text. The text itself comes from predict's catalogue unchanged.
 */
import type {
  DomainState,
  FamilyReport,
  FindingLine,
  GlossaryEntry,
  ProvenanceSource,
} from '@jyotir/predict/src/api';
import { t, type MessageKey } from '../i18n';

/** Calm verdict tones: an icon and neutral colours, never red/green. */
export type VerdictTone = 'favourable' | 'mixed' | 'challenging' | 'unknown';

export function verdictTone(state: DomainState): VerdictTone {
  switch (state) {
    case 'favourable':
    case 'leans-favourable':
      return 'favourable';
    case 'challenging':
    case 'leans-challenging':
      return 'challenging';
    case 'mixed':
      return 'mixed';
    case 'insufficient':
    case 'no-indication':
      return 'unknown';
  }
}

/**
 * Lines that are 'counted for less' (shown under More detail): lower rung, outweighed, or
 * counted under another heading. A line counted under another heading without a role label
 * (the same graha's condition, said once) is itself the explanation and stays visible.
 */
export const isLowerLine = (l: FindingLine): boolean =>
  l.role === 'lower-rung' ||
  l.role === 'outweighed' ||
  (l.role === 'counted-under' && l.roleLabel !== undefined);

export interface FamilyLines {
  /** The lines that decided, the notes counted elsewhere, then those holding only at another birth time. */
  readonly deciding: readonly FindingLine[];
  readonly more: readonly FindingLine[];
}

export function familyLines(f: FamilyReport): FamilyLines {
  const pick = (want: (l: FindingLine) => boolean) =>
    f.lines.filter((l) => !isLowerLine(l) && want(l));
  return {
    deciding: [
      ...pick((l) => l.role === 'counted'),
      ...pick((l) => l.role === 'counted-under'),
      ...pick((l) => l.role === 'alternative'),
    ],
    more: f.lines.filter(isLowerLine),
  };
}

/** A family is shown when it has something to say (as predict's plain-text rendering). */
export const familyShown = (f: FamilyReport): boolean =>
  f.lines.length > 0 || f.notes.length > 0 || f.unevaluatedLabels.length > 0;

/** Author and display name per work abbreviation of the locators (provenance/locator.ts). */
const WORKS: Readonly<Record<string, { author: MessageKey; work: MessageKey }>> = {
  BPHS: { author: 'source.author.parashara', work: 'source.work.bphs' },
  BJ: { author: 'source.author.varahamihira', work: 'source.work.bj' },
  MC: { author: 'source.author.rama', work: 'source.work.mc' },
};

/**
 * "Parashara, BPHS 18.1" from a ProvenanceRef locator ("BPHS 18.1 (etext:sanskrit/...)").
 * The e-text scheme in brackets is data for the Why? panel's record, never reader text.
 */
export function sourceLabel(locator: string): string {
  const cite = locator.replace(/\s*\(.*$/, '').trim();
  const [abbrev = '', ...rest] = cite.split(' ');
  const known = WORKS[abbrev];
  if (!known) return cite;
  return t('source.byAuthor', {
    author: t(known.author),
    work: `${t(known.work)} ${rest.join(' ')}`.trim(),
  });
}

/** "Brihat Parashara Hora Shastra 12.4" for one verse of a provenance record. */
export const verseCite = (s: ProvenanceSource): string =>
  `${s.text} ${String(s.locator.chapter)}.${s.locator.verse}`;

/** A run of text, or a glossary term to underline. */
export type Segment = string | { readonly entry: GlossaryEntry; readonly text: string };

interface Hit {
  readonly start: number;
  readonly end: number;
  readonly entry: GlossaryEntry;
}

/**
 * Splits several texts (in reading order) into segments, marking each glossary term the first
 * time it occurs across them, so a card underlines a term once and not on every line.
 */
export function markTerms(
  texts: readonly string[],
  entries: readonly GlossaryEntry[],
): Segment[][] {
  const seen = new Set<string>();
  return texts.map((text) => {
    const hits: Hit[] = [];
    for (const entry of entries) {
      if (seen.has(entry.id)) continue;
      let best: Hit | undefined;
      for (const m of entry.match) {
        const re = new RegExp(m, 'gi');
        for (let r = re.exec(text); r; r = re.exec(text)) {
          if (r[0].length === 0) break;
          const h = { start: r.index, end: r.index + r[0].length, entry };
          const free = !hits.some((x) => h.start < x.end && x.start < h.end);
          if (free) {
            if (!best || h.start < best.start) best = h;
            break;
          }
        }
      }
      if (best) {
        hits.push(best);
        seen.add(entry.id);
      }
    }
    hits.sort((a, b) => a.start - b.start);
    const out: Segment[] = [];
    let at = 0;
    for (const h of hits) {
      if (h.start > at) out.push(text.slice(at, h.start));
      out.push({ entry: h.entry, text: text.slice(h.start, h.end) });
      at = h.end;
    }
    if (at < text.length) out.push(text.slice(at));
    return out;
  });
}

/** The anchor id of a glossary entry in the page's glossary section. */
export const glossaryAnchor = (id: string): string => `glossary-${id.replace(/^glossary\./, '')}`;
