import type { AssembledReport } from '@jyotir/predict/src/api';
import { t } from '../i18n';

export interface TocItem {
  /** The element id the link targets; the section renders it. */
  id: string;
  label: string;
  children?: readonly TocItem[];
}

export interface TocInput {
  /** The built readings; absent (or failed) hides the readings entries. */
  report?: AssembledReport | undefined;
  /** Year of the as-of date (the year section's heading names it). */
  year: number;
  /** The birth time is not exact, so the uncertainty panel renders. */
  uncertain: boolean;
  /** The ascendant is known, so the houses card renders. */
  hasLagna: boolean;
  /** The yoga report is present, so the yogas card renders. */
  hasYogas: boolean;
  hasGlossary: boolean;
}

/**
 * The report's contents, in render order: every top-level section and, under them, each life-area
 * reading and each chart-details card the page actually renders. The ids are the ones the
 * components put on their sections (report-view.tsx and its children).
 */
export function reportToc(i: TocInput): TocItem[] {
  const items: TocItem[] = [];
  if (i.report) {
    items.push({
      id: 'readings',
      label: t('readings.heading'),
      children: [
        ...i.report.domains.map((d) => ({ id: `domain-${d.domain}`, label: d.title.text })),
        { id: 'popular', label: i.report.popularBlock.label.text },
      ],
    });
  }
  items.push({ id: 'year', label: t('year.heading', { from: i.year, to: i.year + 1 }) });
  const details: TocItem[] = [];
  if (i.uncertain) details.push({ id: 'uncertainty', label: t('unc.title') });
  details.push(
    { id: 'charts', label: t('report.charts') },
    { id: 'planets', label: t('report.planets') },
  );
  if (i.hasLagna) details.push({ id: 'houses', label: t('houses.title') });
  if (i.hasYogas) details.push({ id: 'yogas', label: t('yogas.title') });
  if (i.report) details.push({ id: 'placements', label: i.report.placements.title.text });
  details.push(
    { id: 'strength', label: t('strength.title') },
    { id: 'bphs', label: t('bphs.title') },
    { id: 'dasha', label: t('report.dasha') },
    { id: 'panchang', label: t('report.panchang') },
    { id: 'avakhada', label: t('report.avakhada') },
  );
  items.push({ id: 'chart-details', label: t('readings.appendix'), children: details });
  if (i.hasGlossary) items.push({ id: 'glossary', label: t('glossary.heading') });
  return items;
}
