'use client';

import type { AssembledReport, GlossaryEntry } from '@jyotir/predict/src/api';
import Link from 'next/link';
import { segmentsOf } from '../../lib/readings-model';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Chevron } from '../ui/chevron';
import { DomainCard } from './domain-card';
import { GlossaryText } from './glossary-text';
import { Why } from './why';
import { t } from '../../i18n';

/**
 * The readings, predictions first (plan section 2): the page-level disclaimer, one card per
 * domain (marriage holds its periods), then the popular-tradition block. Impact first (R2):
 * each card and the popular block open in plain words, the technical text behind chevrons.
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
      <section
        id="readings"
        aria-labelledby="readings-heading"
        className="print-section report-section flex flex-col gap-4"
      >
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
          <DomainCard
            key={d.domain}
            domain={d}
            glossary={glossary}
            timeExact={timeExact}
            timing={report.timing.find((tr) => tr.domain === d.domain)}
            pravasa={d.domain === 'career' ? report.pravasa : undefined}
          />
        ))}
      </section>
      <Popular report={report} glossary={glossary} />
    </div>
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
  const match = p.mangal.match;
  return (
    <Card
      aria-labelledby="popular-heading"
      id="popular"
      className="print-section scroll-mt-4 border-dashed"
      data-testid="popular"
    >
      <CardHeader>
        <CardTitle as="h3" id="popular-heading">
          {p.label.text}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-base leading-relaxed" data-testid="popular-impact">
          {p.impact.text}
        </p>
        <Chevron summary={t('readings.popularChevron')} testId="popular-detail">
          <p className="text-base leading-relaxed" data-testid="popular-text">
            <GlossaryText segments={segmentsOf(p.text, glossary)} />
          </p>
          {match ? (
            <Why
              ruleKey={`${match.ruleId}@${String(match.ruleVersion)}`}
              locator={match.provenance.locator}
            />
          ) : null}
        </Chevron>
      </CardContent>
    </Card>
  );
}
