'use client';

import type {
  DomainReport,
  FamilyReport,
  FindingLine,
  GlossaryEntry,
} from '@jyotir/predict/src/api';
import { useMemo } from 'react';
import {
  familyLines,
  familyShown,
  markTerms,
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

/** Every text of a card in reading order, keyed, so glossary terms are marked once per card. */
function cardTexts(d: DomainReport): [string, string][] {
  const out: [string, string][] = [];
  if (d.timeSensitive) out.push(['timeSensitive', d.timeSensitive.text]);
  out.push(['summary', d.summary.text]);
  if (d.mergeNote) out.push(['merge', d.mergeNote.text]);
  if (d.timeNeeded) out.push(['needed', d.timeNeeded.text]);
  d.families.forEach((f, fi) => {
    const { deciding, more } = familyLines(f);
    deciding.forEach((l, li) => out.push([`f${String(fi)}d${String(li)}`, l.text.text]));
    f.notes.forEach((n, ni) => out.push([`f${String(fi)}n${String(ni)}`, n.text]));
    more.forEach((l, li) => out.push([`f${String(fi)}m${String(li)}`, l.text.text]));
  });
  return out;
}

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
  const seg = useMemo(() => {
    const texts = cardTexts(d);
    const marked = markTerms(
      texts.map(([, s]) => s),
      glossary,
    );
    return new Map(texts.map(([k], i) => [k, marked[i] ?? []]));
  }, [d, glossary]);
  const segOf = (k: string, fallback: string): readonly Segment[] => seg.get(k) ?? [fallback];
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
                <GlossaryText segments={segOf('timeSensitive', d.timeSensitive.text)} />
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
          <GlossaryText segments={segOf('summary', d.summary.text)} />
        </p>
        {d.mergeNote ? (
          <p className="text-sm text-muted-foreground">
            <GlossaryText segments={segOf('merge', d.mergeNote.text)} />
          </p>
        ) : null}
        {d.timeNeeded ? (
          <p className="text-sm">
            <GlossaryText segments={segOf('needed', d.timeNeeded.text)} />
          </p>
        ) : null}
        {d.families.map((f, fi) =>
          familyShown(f) ? (
            <Family
              key={`${f.family}-${f.frame}`}
              family={f}
              prefix={`f${String(fi)}`}
              segOf={segOf}
            />
          ) : null,
        )}
      </CardContent>
    </Card>
  );
}

function Family({
  family: f,
  prefix,
  segOf,
}: {
  family: FamilyReport;
  prefix: string;
  segOf: (k: string, fallback: string) => readonly Segment[];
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
            <Line key={li} line={l} segments={segOf(`${prefix}d${String(li)}`, l.text.text)} />
          ))}
          {f.notes.map((n, ni) => (
            <li key={`n${String(ni)}`} className="text-base text-muted-foreground">
              <GlossaryText segments={segOf(`${prefix}n${String(ni)}`, n.text)} />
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
              <Line key={li} line={l} segments={segOf(`${prefix}m${String(li)}`, l.text.text)} />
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
