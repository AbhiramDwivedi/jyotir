/**
 * Content catalogues (ADR 4: rules as code, content as data). Each locale has
 * JSON catalogues under packages/predict/content/<locale>/; entries are ICU
 * MessageFormat (FormatJS intl-messageformat). STYLE.md governs the text.
 */
import { IntlMessageFormat } from 'intl-messageformat';
import enGlossary from '../../content/en/glossary.json';
import enReport from '../../content/en/report.json';
import enRows from '../../content/en/rows.json';
import enRules from '../../content/en/rules.json';
import type { ReviewStatus } from '../types.js';

export type ContentLocale = 'en';
export const CONTENT_LOCALES: readonly ContentLocale[] = ['en'];

export interface ContentEntry {
  readonly id: string;
  readonly text: string;
  readonly status: ReviewStatus;
  readonly sourceRefs: readonly string[];
}

interface CatalogFile {
  readonly locale: string;
  readonly kind: string;
  readonly contentVersion?: string;
  readonly entries: readonly { id: string; text: string; status: string; sourceRefs: string[] }[];
}

export interface Catalog {
  readonly locale: ContentLocale;
  readonly contentVersion: string;
  readonly entries: ReadonlyMap<string, ContentEntry>;
}

const FILES: Readonly<Record<ContentLocale, readonly CatalogFile[]>> = {
  en: [enRows, enRules, enReport],
};

const asStatus = (s: string): ReviewStatus =>
  s === 'reviewed' || s === 'verse-checked' ? s : 'draft';

export function catalog(locale: ContentLocale): Catalog {
  const files = FILES[locale];
  const entries = new Map<string, ContentEntry>();
  for (const f of files)
    for (const e of f.entries) {
      if (entries.has(e.id)) throw new Error(`duplicate content id ${e.id}`);
      entries.set(e.id, { ...e, status: asStatus(e.status) });
    }
  const version = files.find((f) => f.contentVersion)?.contentVersion ?? '0.0.0';
  return { locale, contentVersion: `${locale}@${version}`, entries };
}

/** A rendered piece of catalogue text, with the entry it came from. */
export interface Text {
  readonly id: string;
  readonly text: string;
  readonly status: ReviewStatus;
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

const GLOSSARY: Readonly<Record<ContentLocale, readonly GlossaryEntry[]>> = {
  en: enGlossary.entries.map((e) => ({ ...e, status: asStatus(e.status) })),
};

export function glossary(locale: ContentLocale): readonly GlossaryEntry[] {
  return GLOSSARY[locale];
}

/** Glossary ids whose term occurs in any of `texts`, in glossary order. */
export function glossaryIdsIn(locale: ContentLocale, texts: readonly string[]): string[] {
  const all = texts.join('\n');
  return glossary(locale)
    .filter((g) => g.match.some((m) => new RegExp(m, 'i').test(all)))
    .map((g) => g.id);
}
