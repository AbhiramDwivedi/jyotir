/**
 * Content catalogues (ADR 4: rules as code, content as data). Each locale has
 * JSON catalogues under packages/predict/content/<locale>/; entries are ICU
 * MessageFormat (FormatJS intl-messageformat). STYLE.md governs the text.
 */
import { IntlMessageFormat } from 'intl-messageformat';
import type { ReviewStatus } from '../types.js';
import { CONTENT_FILES, GLOSSARY_FILES } from './content-registry.js';
import type { ContentLocale } from './content-registry.js';

export type { ContentLocale };
export const CONTENT_LOCALES: readonly ContentLocale[] = ['en'];

export interface ContentEntry {
  readonly id: string;
  readonly text: string;
  /**
   * R2: the plain reading of the same entry, for the impact layer ("What this means for you",
   * the periods' plain lines, the popular block's first sentence): life terms, no technical
   * words and no citations (STYLE.md section 6). Set on every rule line, row summary, period
   * line and popular block entry.
   */
  readonly impact?: string;
  readonly status: ReviewStatus;
  readonly sourceRefs: readonly string[];
}

export interface Catalog {
  readonly locale: ContentLocale;
  readonly contentVersion: string;
  readonly entries: ReadonlyMap<string, ContentEntry>;
}

const asStatus = (s: string): ReviewStatus =>
  s === 'reviewed' || s === 'verse-checked' ? s : 'draft';

export function catalog(locale: ContentLocale): Catalog {
  const files = CONTENT_FILES[locale];
  const entries = new Map<string, ContentEntry>();
  for (const f of files)
    for (const e of f.entries) {
      if (entries.has(e.id)) throw new Error(`duplicate content id ${e.id}`);
      entries.set(e.id, { ...e, status: asStatus(e.status) });
    }
  const versions = files.flatMap((f) => (f.contentVersion ? [f.contentVersion] : []));
  if (versions.length > 1) throw new Error('contentVersion is set in more than one content file');
  const version = versions[0] ?? '0.0.0';
  return { locale, contentVersion: `${locale}@${version}`, entries };
}

/** A rendered piece of catalogue text, with the entry it came from. */
export interface Text {
  readonly id: string;
  readonly text: string;
  readonly status: ReviewStatus;
  /**
   * Glossary terms used here for the first time in their part of the report (one domain, the
   * periods, the popular block), in text order. Set by buildReport on the texts a reader sees.
   */
  readonly terms?: readonly TermUse[];
}

/** One glossary term in a text: the entry id and the [start, end) offsets of the words. */
export interface TermUse {
  readonly id: string;
  readonly start: number;
  readonly end: number;
}

export type Args = Readonly<Record<string, string | number>>;

type RenderTracer = (id: string, args: Args) => void;
let tracer: RenderTracer | undefined;
/** Test hook: observe every render's entry id and arguments; undefined stops it. */
export function traceRenders(t: RenderTracer | undefined): void {
  tracer = t;
}

export function render(cat: Catalog, id: string, args: Args = {}): Text {
  tracer?.(id, args);
  const e = cat.entries.get(id);
  if (!e) throw new Error(`no ${cat.locale} content for ${id}`);
  const out = new IntlMessageFormat(e.text, cat.locale).format(args);
  return { id, text: String(out), status: e.status };
}

/** The plain reading of an entry (ContentEntry.impact), with the same arguments as its text. */
export function renderImpact(cat: Catalog, id: string, args: Args = {}): Text {
  tracer?.(id, args);
  const e = cat.entries.get(id);
  if (!e?.impact) throw new Error(`no ${cat.locale} impact for ${id}`);
  const out = new IntlMessageFormat(e.impact, cat.locale).format(args);
  return { id, text: String(out), status: e.status };
}

/** A glossary entry (content/<locale>/glossary.json): a term the report uses, explained once. */
export interface GlossaryEntry {
  readonly id: string;
  readonly term: string;
  /** The Sanskrit or Hindi term. */
  readonly sanskrit: string;
  /** One plain line. */
  readonly text: string;
  /** Patterns (regular expression sources, case-insensitive) that mark the term in report text. */
  readonly match: readonly string[];
  readonly status: ReviewStatus;
  readonly sourceRefs: readonly string[];
}

function loadGlossary(locale: ContentLocale): readonly GlossaryEntry[] {
  const ids = new Set<string>();
  return GLOSSARY_FILES[locale].flatMap((f) =>
    f.entries.map((e) => {
      if (ids.has(e.id)) throw new Error(`duplicate glossary id ${e.id}`);
      ids.add(e.id);
      return { ...e, status: asStatus(e.status) };
    }),
  );
}

const GLOSSARY: Readonly<Record<ContentLocale, readonly GlossaryEntry[]>> = {
  en: loadGlossary('en'),
};

export function glossary(locale: ContentLocale): readonly GlossaryEntry[] {
  return GLOSSARY[locale];
}

/**
 * Marks each glossary term the first time it occurs across `texts` (read in order). Within a
 * text the earliest occurrence wins, and of two starting together the longer ("lord of your
 * seventh house" over "seventh house"); a term overlapping one already marked is passed over
 * and may be marked at a later occurrence. Later texts do not repeat a term already marked.
 */
export function termUses(locale: ContentLocale, texts: readonly string[]): TermUse[][] {
  const entries = glossary(locale);
  const seen = new Set<string>();
  return texts.map((text) => {
    const found: TermUse[] = [];
    for (const entry of entries) {
      if (seen.has(entry.id)) continue;
      for (const m of entry.match) {
        const re = new RegExp(m, 'gi');
        for (let r = re.exec(text); r; r = re.exec(text)) {
          if (r[0].length === 0) break;
          found.push({ id: entry.id, start: r.index, end: r.index + r[0].length });
        }
      }
    }
    found.sort((a, b) => a.start - b.start || b.end - a.end);
    const hits: TermUse[] = [];
    for (const h of found) {
      if (seen.has(h.id) || hits.some((x) => h.start < x.end && x.start < h.end)) continue;
      hits.push(h);
      seen.add(h.id);
    }
    return hits;
  });
}
