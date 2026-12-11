'use client';

import type {
  DomainReport,
  FamilyReport,
  FindingLine,
  GlossaryEntry,
  PravasaReport,
  Text,
  TimingReport,
} from '@jyotir/predict/src/api';
import {
  familyLines,
  familyShown,
  segmentsOf,
  verdictTone,
  type Segment,
} from '../../lib/readings-model';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Chevron } from '../ui/chevron';
import { JumpLink } from '../ui/jump-link';
import { Toggletip } from '../ui/toggletip';
import { GlossaryText } from './glossary-text';
import { PravasaSection } from './pravasa-section';
import { VerdictLabel } from './verdict';
import { Why } from './why';
import { t, tn } from '../../i18n';

/** An h4 inside a card: small muted label, visibly below the card's serif h3. */
const SUBHEAD = 'text-sm font-semibold tracking-wide text-muted-foreground';

/**
 * One domain, impact first (R2): the plain headline under the title and verdict badge, "What
 * this means for you", for marriage "When"; the technical text (summary, family findings with
 * their citations and Why? panels, the period reasons) behind closed chevrons.
 */
export function DomainCard({
  domain: d,
  glossary,
  timeExact,
  timing,
  pravasa,
}: {
  domain: DomainReport;
  glossary: readonly GlossaryEntry[];
  /** False when the birth time is uncertain or unknown: link the uncertainty panel. */
  timeExact: boolean;
  /** The domain's periods (marriage). */
  timing?: TimingReport | undefined;
  /** The career card's away-from-home block (section 11.7). */
  pravasa?: PravasaReport | undefined;
}) {
  // predict marks each glossary term at its first use in the card (Text.terms)
  const segOf = (x: Text): readonly Segment[] => segmentsOf(x, glossary);
  const draft = d.summary.status !== 'reviewed';
  const headingId = `reading-${d.domain}`;

  return (
    <Card
      id={`domain-${d.domain}`}
      aria-labelledby={headingId}
      data-testid={`domain-${d.domain}`}
      className="print-section scroll-mt-4"
    >
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 id={headingId} className="font-serif text-2xl font-semibold sm:text-3xl">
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
        <p className="font-serif text-xl leading-snug" data-testid="domain-headline">
          {d.headline.text}
        </p>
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
        {d.grounds || d.driver ? (
          <div className="flex flex-col gap-1.5 text-sm" data-testid="domain-grounds">
            {d.grounds ? (
              <p data-testid="grounds">
                <GlossaryText segments={segOf(d.grounds)} />
              </p>
            ) : null}
            {d.driver ? (
              <p data-testid="driver">
                <GlossaryText segments={segOf(d.driver)} />
              </p>
            ) : null}
          </div>
        ) : null}
        <section aria-labelledby={`${headingId}-impact`} className="flex flex-col gap-1.5">
          <h4 id={`${headingId}-impact`} className={SUBHEAD}>
            {t('readings.impactHeading')}
          </h4>
          <p className="text-base leading-relaxed" data-testid="domain-impact">
            {d.impact.map((i) => i.text.text).join(' ')}
          </p>
          {d.careNote ? (
            <p className="text-sm text-muted-foreground" data-testid="care-note">
              <GlossaryText segments={segOf(d.careNote)} />
            </p>
          ) : null}
        </section>
        {timing ? <When timing={timing} glossary={glossary} headingId={headingId} /> : null}
        {pravasa ? (
          <PravasaSection pravasa={pravasa} glossary={glossary} headingId={headingId} />
        ) : null}
        <Chevron summary={t('readings.whyChevron')} testId="why-we-say">
          <p className="text-sm text-muted-foreground" data-testid="overall-state">
            {t('readings.overall', { state: d.stateLabel.text })}
          </p>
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
          {timing?.none ? (
            <p className="text-sm" data-testid="periods-none">
              <GlossaryText segments={segmentsOf(timing.none, glossary)} />
            </p>
          ) : null}
        </Chevron>
      </CardContent>
    </Card>
  );
}

/**
 * "When" (headed only when it has lines): the running mahadasha and antardasha first, as one
 * line (muted when they do not bear on the domain), then the periods in plain words (current and
 * next shown), then behind a chevron the earlier ones (from birth), the later ones and, under
 * their own label, the full list with each period's reasons and Why?, past periods muted; a
 * neutral running period's reason sits after the past ones.
 */
function When({
  timing,
  glossary,
  headingId,
}: {
  timing: TimingReport;
  glossary: readonly GlossaryEntry[];
  headingId: string;
}) {
  const seg = (x: Text) => segmentsOf(x, glossary);
  const shown = timing.when.filter((w) => w.shown);
  const earlier = timing.when.filter((w) => w.past);
  const later = timing.when.filter((w) => !w.shown && !w.past);
  const now = timing.now;
  const reason = now?.reason;
  // The neutral reason sits where the running periods fall: after the past ones.
  const at = timing.lines.findIndex((l) => !l.past);
  const reasonItem = reason ? (
    <li
      key="now"
      className="print-avoid border-l-2 border-border pl-3"
      data-testid="period-now"
      data-neutral="true"
    >
      <p className="text-sm text-muted-foreground">
        <GlossaryText segments={seg(reason)} />
      </p>
    </li>
  ) : null;
  // "When" heads its lines only when it has some.
  const heading = now !== undefined || timing.whenNone !== undefined || shown.length > 0;
  return (
    <section
      aria-labelledby={heading ? `${headingId}-when` : undefined}
      className="flex flex-col gap-2"
    >
      {heading ? (
        <h4 id={`${headingId}-when`} className={SUBHEAD}>
          {t('readings.when')}
        </h4>
      ) : null}
      {now ? (
        <p
          className={`text-base${now.neutral ? ' text-muted-foreground' : ''}`}
          data-testid="when-now"
          data-neutral={now.neutral ? 'true' : undefined}
        >
          {now.text.text}
        </p>
      ) : null}
      {timing.whenNone ? (
        <p className="text-base" data-testid="when-none">
          {timing.whenNone.text}
        </p>
      ) : null}
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-1.5" data-testid="when">
          {shown.map((w) => (
            <li
              key={w.startUtc + w.direction}
              className={w.quiet ? 'text-base text-muted-foreground' : 'text-base'}
              data-testid="when-line"
              data-quiet={w.quiet ? 'true' : undefined}
            >
              {w.text.text}
            </li>
          ))}
        </ul>
      ) : null}
      {timing.lines.length > 0 || reasonItem ? (
        <Chevron summary={t('readings.periodsChevron')} testId="periods">
          {earlier.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h5 className="text-sm font-semibold text-muted-foreground">
                {t('readings.periodsEarlier')}
              </h5>
              <ul className="flex flex-col gap-1.5" data-testid="when-earlier">
                {earlier.map((w) => (
                  <li
                    key={w.startUtc + w.direction}
                    className="text-base text-muted-foreground"
                    data-testid="when-line"
                    data-quiet={w.quiet ? 'true' : undefined}
                  >
                    {w.text.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {later.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h5 className="text-sm font-semibold text-muted-foreground">
                {t('readings.periodsLater')}
              </h5>
              <ul className="flex flex-col gap-1.5" data-testid="when-later">
                {later.map((w) => (
                  <li
                    key={w.startUtc + w.direction}
                    className={w.quiet ? 'text-base text-muted-foreground' : 'text-base'}
                    data-testid="when-line"
                    data-quiet={w.quiet ? 'true' : undefined}
                  >
                    {w.text.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <h5 className="text-sm font-semibold text-muted-foreground" data-testid="periods-reasons">
            {t('readings.periodsReasons')}
          </h5>
          {timing.intro ? (
            <p className="text-base leading-relaxed" data-testid="periods-intro">
              <GlossaryText segments={seg(timing.intro)} />
            </p>
          ) : null}
          <ul className="flex flex-col gap-3">
            {timing.lines.flatMap((l, i) => [
              ...(i === at && reasonItem ? [reasonItem] : []),
              <li
                key={i}
                className="print-avoid border-l-2 border-border pl-3"
                data-testid="period"
                data-past={l.past ? 'true' : undefined}
              >
                <p className={`text-base leading-relaxed${l.past ? ' text-muted-foreground' : ''}`}>
                  <GlossaryText segments={seg(l.text)} />
                </p>
                <p className="text-sm text-muted-foreground">
                  <GlossaryText segments={seg(l.why)} />
                </p>
                <Why ruleKey={l.ruleKey} locator={l.locator} />
              </li>,
            ])}
            {at < 0 ? reasonItem : null}
          </ul>
        </Chevron>
      ) : null}
    </section>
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
      {f.stateNote ? (
        <p className="text-sm text-muted-foreground" data-testid="state-note">
          <GlossaryText segments={segOf(f.stateNote)} />
        </p>
      ) : null}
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
