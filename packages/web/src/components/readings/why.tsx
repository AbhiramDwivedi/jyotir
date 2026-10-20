'use client';

import {
  PROVENANCE_OMITTED_EN,
  loadProvenance,
  type ProvenanceRecord,
} from '@jyotir/predict/src/api';
import { useState } from 'react';
import { sourceLabel, verseCite } from '../../lib/readings-model';
import { t } from '../../i18n';

type Loaded =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; record: ProvenanceRecord }
  | { kind: 'missing' };

/**
 * "Why?" for one finding: the source line is always visible (and printed); opening it loads
 * the reader part of the rule's provenance record on demand and shows each verse in Sanskrit,
 * our translation of only the clause the rule uses (and, when the verse says more, that the
 * rest is not used here; the full translation is never shipped), and the reader's note on any
 * editorial choice (noteEn). Stays closed when printing (data-print="closed").
 */
export function Why({ ruleKey, locator }: { ruleKey: string; locator: string }) {
  const [state, setState] = useState<Loaded>({ kind: 'idle' });

  const load = (): void => {
    if (state.kind !== 'idle') return;
    setState({ kind: 'loading' });
    void loadProvenance(ruleKey).then((record) => {
      setState(record ? { kind: 'ready', record } : { kind: 'missing' });
    });
  };

  return (
    <details
      className="why mt-1 text-sm"
      data-print="closed"
      data-testid="why"
      onToggle={(e) => {
        if (e.currentTarget.open) load();
      }}
    >
      <summary className="inline-flex cursor-pointer items-baseline gap-1.5 rounded-sm text-muted-foreground hover:text-primary">
        <span className="screen-only font-medium text-primary">{t('why.label')}</span>
        <span className="print-only-inline">{t('why.sourcePrint')}</span>
        <span data-testid="why-source">{sourceLabel(locator)}</span>
      </summary>
      <div className="mt-2 flex flex-col gap-3 rounded-md border border-border bg-background p-3">
        {state.kind === 'loading' || state.kind === 'idle' ? (
          <p className="text-muted-foreground">{t('why.loading')}</p>
        ) : state.kind === 'missing' ? (
          <p className="text-muted-foreground">{t('why.missing')}</p>
        ) : (
          <WhyRecord record={state.record} />
        )}
      </div>
    </details>
  );
}

function WhyRecord({ record }: { record: ProvenanceRecord }) {
  return (
    <>
      {record.sources.map((s, i) => (
        <figure key={i} className="flex flex-col gap-1.5">
          <figcaption className="font-medium">{verseCite(s)}</figcaption>
          <blockquote
            lang="sa"
            className="font-deva text-base leading-relaxed text-foreground"
            data-testid="why-verse"
          >
            {s.verseSa}
          </blockquote>
          <p data-testid="why-translation">
            <span className="font-medium">{t('why.translation')}</span> {s.translationShownEn}
            {s.omitted ? (
              <>
                {' '}
                <span className="text-muted-foreground" data-testid="why-omitted">
                  {PROVENANCE_OMITTED_EN}
                </span>
              </>
            ) : null}
          </p>
        </figure>
      ))}
      {record.noteEn ? (
        <p data-testid="why-note">
          <span className="font-medium">{t('why.note')}</span> {record.noteEn}
        </p>
      ) : null}
      {record.review.status !== 'reviewed' ? (
        <p className="text-muted-foreground">{t('why.draft')}</p>
      ) : null}
    </>
  );
}
