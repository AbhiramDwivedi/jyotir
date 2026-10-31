/**
 * The content files each locale loads, in one place. The shared catalogues (rows, rules,
 * report, glossary) stay in content/<locale>/. A domain may bring its own files, e.g.
 * content/en/<domain>/{rows,rules,report}.json (and glossary.json): add one import and one list
 * entry here. Entry ids must be unique across all files (catalog() throws on a duplicate), and
 * `contentVersion` is set in exactly one file (report.json; catalog() throws on a second).
 */
import enGlossary from '../../content/en/glossary.json';
import enReport from '../../content/en/report.json';
import enMarriageReport from '../../content/en/marriage/report.json';
import enPersonalityReport from '../../content/en/personality/report.json';
import enChildrenReport from '../../content/en/children/report.json';
import enChildrenRows from '../../content/en/children/rows.json';
import enChildrenRules from '../../content/en/children/rules.json';
import enRows from '../../content/en/rows.json';
import enRules from '../../content/en/rules.json';

export type ContentLocale = 'en';

export interface CatalogFile {
  readonly locale: string;
  readonly kind: string;
  readonly contentVersion?: string;
  readonly entries: readonly {
    id: string;
    text: string;
    impact?: string;
    status: string;
    sourceRefs: string[];
  }[];
}

/** One glossary file: terms the report explains once. */
export interface GlossaryFile {
  readonly entries: readonly {
    id: string;
    term: string;
    sanskrit: string;
    text: string;
    match: string[];
    status: string;
    sourceRefs: string[];
  }[];
}

export const CONTENT_FILES: Readonly<Record<ContentLocale, readonly CatalogFile[]>> = {
  en: [
    enRows,
    enRules,
    enReport,
    enMarriageReport,
    enPersonalityReport,
    enChildrenRows,
    enChildrenRules,
    enChildrenReport,
  ],
};

export const GLOSSARY_FILES: Readonly<Record<ContentLocale, readonly GlossaryFile[]>> = {
  en: [enGlossary],
};
