/**
 * Content catalogues (ADR 4: rules as code, content as data). Each locale has
 * JSON catalogues under packages/predict/content/<locale>/; entries are ICU
 * MessageFormat (FormatJS intl-messageformat). STYLE.md governs the text.
 */
import { IntlMessageFormat } from 'intl-messageformat';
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

export function render(cat: Catalog, id: string, args: Args = {}): Text {
  const e = cat.entries.get(id);
  if (!e) throw new Error(`no ${cat.locale} content for ${id}`);
  const out = new IntlMessageFormat(e.text, cat.locale).format(args);
  return { id, text: String(out), status: e.status };
}
