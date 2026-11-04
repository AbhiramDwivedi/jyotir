/**
 * Pure view model for the readings (M4b): verdict tones, how a family's lines split into
 * deciding lines and 'More detail', the reader-facing source of a finding, and the segments
 * of a text at the glossary terms predict marked on it. The text itself comes from predict's catalogue unchanged.
 */
import { familyLineOrder } from '@jyotir/predict/src/api';
import type {
  DomainState,
  FamilyReport,
  FindingLine,
  GlossaryEntry,
  ProvenanceSource,
  Text,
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

export interface FamilyLines {
  /** The lines that decided, the notes counted elsewhere, then those holding only at another birth time. */
  readonly deciding: readonly FindingLine[];
  readonly more: readonly FindingLine[];
}

/** Deciding lines and 'More detail', in predict's reading order (the order its glossary marks follow). */
export const familyLines = (f: FamilyReport): FamilyLines => familyLineOrder(f);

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

/**
 * Splits one text into segments at the glossary terms predict marked on it (Text.terms: each
 * term at its first use in its part of the report), so the web never re-runs the patterns.
 */
/**
 * A no-break space before every opening parenthesis, so a citation such as "(BPHS 18.4)" never
 * starts a line on its own, leaving "strong (" behind on a phone. Same length, so term offsets hold.
 */
export const keepParenWithWord = (s: string): string => s.replace(/ \(/g, '\u00a0(');

export function segmentsOf(text: Text, entries: readonly GlossaryEntry[]): Segment[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const out: Segment[] = [];
  const plain = (s: string): void => {
    out.push(keepParenWithWord(s));
  };
  let at = 0;
  for (const u of text.terms ?? []) {
    const entry = byId.get(u.id);
    if (!entry || u.start < at) continue;
    if (u.start > at) plain(text.text.slice(at, u.start));
    out.push({ entry, text: text.text.slice(u.start, u.end) });
    at = u.end;
  }
  if (at < text.text.length) plain(text.text.slice(at));
  return out;
}

/** The anchor id of a glossary entry in the page's glossary section. */
export const glossaryAnchor = (id: string): string => `glossary-${id.replace(/^glossary\./, '')}`;
