'use client';

import type { AssembledReport, GlossaryEntry } from '@jyotir/predict/src/api';
import Link from 'next/link';
import { useMemo } from 'react';
import { markTerms } from '../../lib/readings-model';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { DomainCard } from './domain-card';
import { GlossaryText } from './glossary-text';
import { Why } from './why';
import { t } from '../../i18n';

/**
 * The readings, predictions first (plan section 2): the page-level disclaimer, one card per
 * domain, the periods, then the popular-tradition block.
 */
export function Readings({
  report,
  glossary,
  timeExact,
}: {
  report: AssembledReport;
  glossary: readonly GlossaryEntry[];
  timeExact: boolean;
}) {
  return (
    <div className="flex flex-col gap-6" data-testid="readings">
      <section aria-labelledby="readings-heading" className="print-section flex flex-col gap-4">
        <h2 id="readings-heading" className="font-serif text-2xl font-semibold sm:text-3xl">
          {t('readings.heading')}
        </h2>
        <p
          className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm"
          data-testid="readings-disclaimer"
        >
          {t('readings.disclaimer')}{' '}
          <Link href="/about/" className="no-print underline underline-offset-2 hover:text-primary">
            {t('readings.disclaimerLink')}
          </Link>
        </p>
        {report.domains.map((d) => (
          <DomainCard key={d.domain} domain={d} glossary={glossary} timeExact={timeExact} />
        ))}
      </section>
      {report.timing.map((tr) => (
        <Periods key={tr.domain} timing={tr} glossary={glossary} />
      ))}
      <Popular report={report} glossary={glossary} />
    </div>
  );
}

function Periods({
  timing,
  glossary,
}: {
  timing: AssembledReport['timing'][number];
  glossary: readonly GlossaryEntry[];
}) {
  const texts = useMemo(
    () => [
      timing.intro?.text ?? '',
      timing.none?.text ?? '',
      ...timing.lines.flatMap((l) => [l.text.text, l.why.text]),
    ],
    [timing],
  );
  const seg = useMemo(() => markTerms(texts, glossary), [texts, glossary]);
  return (
    <Card aria-labelledby="periods-heading" data-testid="periods" className="print-section">
      <CardHeader>
        <CardTitle id="periods-heading">{t('readings.periods')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {timing.intro ? (
          <p className="text-base leading-relaxed" data-testid="periods-intro">
            <GlossaryText segments={seg[0] ?? []} />
          </p>
        ) : null}
        {timing.none ? (
          <p className="text-base">
            <GlossaryText segments={seg[1] ?? []} />
          </p>
        ) : null}
        {timing.lines.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {timing.lines.map((l, i) => (
              <li
                key={i}
                className="print-avoid border-l-2 border-border pl-3"
                data-testid="period"
              >
                <p className="text-base leading-relaxed">
                  <GlossaryText segments={seg[2 + 2 * i] ?? []} />
                </p>
                <p className="text-sm text-muted-foreground">
                  <GlossaryText segments={seg[3 + 2 * i] ?? []} />
                </p>
                <Why ruleKey={l.ruleKey} locator={l.locator} />
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Popular({
  report,
  glossary,
}: {
  report: AssembledReport;
  glossary: readonly GlossaryEntry[];
}) {
  const p = report.popularBlock;
  const text = p.text?.text;
  const seg = useMemo(
    () => (text ? (markTerms([text], glossary)[0] ?? [text]) : []),
    [text, glossary],
  );
  const match = p.mangal.match;
  return (
    <Card
      aria-labelledby="popular-heading"
      className="print-section border-dashed"
      data-testid="popular"
    >
      <CardHeader>
        <CardTitle id="popular-heading">{p.label.text}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {text ? (
          <p className="text-base leading-relaxed">
            <GlossaryText segments={seg} />
          </p>
        ) : (
          <p className="text-base">{t('readings.popularAbsent')}</p>
        )}
        {match ? (
          <Why
            ruleKey={`${match.ruleId}@${String(match.ruleVersion)}`}
            locator={match.provenance.locator}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
