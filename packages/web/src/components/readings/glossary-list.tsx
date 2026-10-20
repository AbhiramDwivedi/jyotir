import type { GlossaryEntry } from '@jyotir/predict/src/api';
import { glossaryAnchor } from '../../lib/readings-model';
import { t } from '../../i18n';

/** The glossary as a definition list: term, Sanskrit/Hindi term, one plain line. */
export function GlossaryList({ entries }: { entries: readonly GlossaryEntry[] }) {
  return (
    <dl className="flex flex-col gap-3" data-testid="glossary-list">
      {entries.map((g) => (
        <div
          key={g.id}
          id={glossaryAnchor(g.id)}
          className="print-avoid scroll-mt-4 gap-x-6 sm:grid sm:grid-cols-[12rem_1fr]"
        >
          <dt className="font-semibold">
            {g.term}
            <span className="block text-sm font-normal text-muted-foreground">
              {t('glossary.sanskrit', { term: g.sanskrit })}
            </span>
          </dt>
          <dd className="text-base">{g.text}</dd>
        </div>
      ))}
    </dl>
  );
}
