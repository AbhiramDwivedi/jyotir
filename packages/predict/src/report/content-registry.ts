/**
 * The content files each locale loads, in one place. The shared catalogues (rows, rules,
 * report, glossary) stay in content/<locale>/. A domain may bring its own files, e.g.
 * content/en/<domain>/{rows,rules,report}.json (and glossary.json): add one import and one list
 * entry here. Entry ids must be unique across all files (catalog() throws on a duplicate), and
 * `contentVersion` is set in exactly one file (report.json; catalog() throws on a second).
 */
import enGlossary from '../../content/en/glossary.json';
import enEducationReport from '../../content/en/education/report.json';
import enEducationRows from '../../content/en/education/rows.json';
import enEducationRules from '../../content/en/education/rules.json';
import enReport from '../../content/en/report.json';
import enHealthReport from '../../content/en/health/report.json';
import enHealthRows from '../../content/en/health/rows.json';
import enHealthRules from '../../content/en/health/rules.json';
import enMarriageReport from '../../content/en/marriage/report.json';
import enPersonalityReport from '../../content/en/personality/report.json';
import enCareerRows from '../../content/en/career/rows.json';
import enCareerRules from '../../content/en/career/rules.json';
import enCareerReport from '../../content/en/career/report.json';
import enWealthReport from '../../content/en/wealth/report.json';
import enWealthRows from '../../content/en/wealth/rows.json';
import enWealthRules from '../../content/en/wealth/rules.json';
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
    enCareerRows,
    enCareerRules,
    enCareerReport,
    enWealthRows,
    enWealthRules,
    enWealthReport,
    enHealthRows,
    enHealthRules,
    enHealthReport,
    enChildrenRows,
    enChildrenRules,
    enChildrenReport,
    enEducationRows,
    enEducationRules,
    enEducationReport,
  ],
};

export const GLOSSARY_FILES: Readonly<Record<ContentLocale, readonly GlossaryFile[]>> = {
  en: [enGlossary],
};
