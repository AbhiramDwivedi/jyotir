'use client';

import type {
  DomainReport,
  FamilyReport,
  FindingLine,
  GlossaryEntry,
  Text,
} from '@jyotir/predict/src/api';
import {
  familyLines,
  familyShown,
  segmentsOf,
  verdictTone,
  type Segment,
} from '../../lib/readings-model';
import { Card, CardContent, CardHeader } from '../ui/card';
import { JumpLink } from '../ui/jump-link';
import { Toggletip } from '../ui/toggletip';
import { GlossaryText } from './glossary-text';
import { VerdictLabel } from './verdict';
import { Why } from './why';
import { t, tn } from '../../i18n';

export function DomainCard({
  domain: d,
  glossary,
  timeExact,
}: {
  domain: DomainReport;
  glossary: readonly GlossaryEntry[];
  /** False when the birth time is uncertain or unknown: link the uncertainty panel. */
  timeExact: boolean;
}) {
  // predict marks each glossary term at its first use in the card (Text.terms)
  const segOf = (x: Text): readonly Segment[] => segmentsOf(x, glossary);
  const draft = d.summary.status !== 'reviewed';
  const headingId = `reading-${d.domain}`;

  return (
    <Card aria-labelledby={headingId} data-testid={`domain-${d.domain}`} className="print-section">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 id={headingId} className="font-serif text-2xl font-semibold">
            {d.title.text}
          </h3>
          <VerdictLabel tone={verdictTone(d.state)} text={d.stateLabel.text} />
          {draft ? (
            <>
              <Toggletip
                label={t('readings.draft')}
                className="screen-only"
                triggerClassName="inline-flex items-center rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                testId="draft-badge"
              >
                {t('readings.draftTip')}
              </Toggletip>
              <span className="print-only-inline text-xs">{t('readings.draftPrint')}</span>
            </>
          ) : null}
        </div>
        {!timeExact || d.timeSensitive ? (
          <div
            className="flex flex-col gap-1 border-l-2 border-gold pl-3 text-sm"
            data-testid="time-note"
          >
            {d.timeSensitive ? (
              <p>
                <GlossaryText segments={segOf(d.timeSensitive)} />
              </p>
            ) : null}
            {!timeExact ? (
              <JumpLink
                to="uncertainty"
                className="no-print self-start text-primary underline underline-offset-2"
              >
                {t('readings.timeLink')}
              </JumpLink>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <p className="text-base leading-relaxed" data-testid="domain-summary">
          <GlossaryText segments={segOf(d.summary)} />
        </p>
        {d.mergeNote ? (
          <p className="text-sm text-muted-foreground">
            <GlossaryText segments={segOf(d.mergeNote)} />
          </p>
        ) : null}
        {d.timeNeeded ? (
          <p className="text-sm">
            <GlossaryText segments={segOf(d.timeNeeded)} />
          </p>
        ) : null}
        {d.families.map((f) =>
          familyShown(f) ? (
            <Family key={`${f.family}-${f.frame}`} family={f} segOf={segOf} />
          ) : null,
        )}
      </CardContent>
    </Card>
  );
}

function Family({
  family: f,
  segOf,
}: {
  family: FamilyReport;
  segOf: (x: Text) => readonly Segment[];
}) {
  const { deciding, more } = familyLines(f);
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4" data-testid="family">
      <h4 className="flex flex-wrap items-baseline justify-between gap-x-3 font-serif text-lg font-semibold">
        <span>
          {t('readings.familyHeading', { title: f.title.text, frame: f.frameLabel.text })}
        </span>
        <span className="font-sans text-sm font-normal text-muted-foreground">
          {f.stateLabel.text}
        </span>
      </h4>
      {deciding.length > 0 || f.notes.length > 0 || f.unevaluatedLabels.length > 0 ? (
        <ul className="flex flex-col gap-3" data-testid="deciding-lines">
          {deciding.map((l, li) => (
            <Line key={li} line={l} segments={segOf(l.text)} />
          ))}
          {f.notes.map((n, ni) => (
            <li key={`n${String(ni)}`} className="text-base text-muted-foreground">
              <GlossaryText segments={segOf(n)} />
            </li>
          ))}
          {f.unevaluatedLabels.map((u, ui) => (
            <li key={`u${String(ui)}`} className="text-sm text-muted-foreground">
              {u.text}
            </li>
          ))}
        </ul>
      ) : null}
      {more.length > 0 ? (
        <details
          className="more-detail rounded-md bg-background px-3 py-2"
          data-testid="more-detail"
        >
          <summary className="cursor-pointer text-sm font-medium text-primary">
            {tn('readings.moreDetail', more.length)}
          </summary>
          <ul className="mt-2 flex flex-col gap-3">
            {more.map((l, li) => (
              <Line key={li} line={l} segments={segOf(l.text)} />
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function Line({ line, segments }: { line: FindingLine; segments: readonly Segment[] }) {
  return (
    <li className="print-avoid flex flex-col" data-testid="finding" data-role={line.role}>
      <p className="text-base leading-relaxed">
        <GlossaryText segments={segments} />
      </p>
      {line.roleLabel ? (
        <p className="text-sm text-muted-foreground" data-testid="role-label">
          {line.roleLabel.text}
        </p>
      ) : null}
      <Why ruleKey={line.ruleKey} locator={line.locator} />
    </li>
  );
}
