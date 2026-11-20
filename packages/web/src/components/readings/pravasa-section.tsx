'use client';

import type { GlossaryEntry, PravasaReport, Text } from '@jyotir/predict/src/api';
import { segmentsOf, type Segment } from '../../lib/readings-model';
import { Chevron } from '../ui/chevron';
import { GlossaryText } from './glossary-text';
import { t } from '../../i18n';

const SUBHEAD = 'text-sm font-semibold tracking-wide text-muted-foreground';

/**
 * The career card's "away from home" block (decision-tables.md section 11.7): the plain
 * paragraph and the current and next When lines; behind a chevron the findings, the other
 * periods and each period's reason; then the popular-tradition block, labelled as such. It
 * renders nothing when no rule fires, no period applies and no popular reading applies.
 * predict marks each glossary term at its first use in the block (Text.terms).
 */
export function PravasaSection({
  pravasa: p,
  glossary,
  headingId,
}: {
  pravasa: PravasaReport;
  glossary: readonly GlossaryEntry[];
  headingId: string;
}) {
  const seg = (x: Text): readonly Segment[] => segmentsOf(x, glossary);
  const shown = p.when.filter((w) => w.shown);
  const hidden = p.when.filter((w) => !w.shown);
  const classical = p.impact !== undefined || p.when.length > 0;
  if (!classical && !p.popular) return null;
  const id = `${headingId}-away`;
  return (
    <>
      {classical ? (
        <section aria-labelledby={id} className="flex flex-col gap-2" data-testid="pravasa">
          <h4 id={id} className={SUBHEAD}>
            {p.label.text}
          </h4>
          {p.impact ? (
            <p className="text-base leading-relaxed" data-testid="pravasa-impact">
              <GlossaryText segments={seg(p.impact)} />
            </p>
          ) : null}
          {p.whenLead ? (
            <p className="text-base">
              <GlossaryText segments={seg(p.whenLead)} />
            </p>
          ) : null}
          {shown.length > 0 ? (
            <ul className="flex flex-col gap-1.5" data-testid="pravasa-when">
              {shown.map((w) => (
                <li key={w.startUtc + w.tone} className="text-base" data-testid="pravasa-when-line">
                  <GlossaryText segments={seg(w.text)} />
                </li>
              ))}
            </ul>
          ) : null}
          <Chevron summary={t('readings.whyChevron')} testId="pravasa-why">
            {p.findings.length > 0 ? (
              <ul className="flex flex-col gap-1.5" data-testid="pravasa-findings">
                {p.findings.map((f) => (
                  <li key={f.id} className="text-base leading-relaxed">
                    <GlossaryText segments={seg(f)} />
                  </li>
                ))}
              </ul>
            ) : null}
            {hidden.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <h5 className="text-sm font-semibold text-muted-foreground">
                  {t('readings.periodsChevron')}
                </h5>
                <ul className="flex flex-col gap-1.5">
                  {hidden.map((w) => (
                    <li
                      key={w.startUtc + w.tone}
                      className={w.past ? 'text-base text-muted-foreground' : 'text-base'}
                      data-testid="pravasa-when-line"
                      data-past={w.past ? 'true' : undefined}
                    >
                      <GlossaryText segments={seg(w.text)} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {p.when.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <h5 className="text-sm font-semibold text-muted-foreground">
                  {t('readings.periodsReasons')}
                </h5>
                <ul className="flex flex-col gap-1.5" data-testid="pravasa-reasons">
                  {p.when.flatMap((w) =>
                    w.reasons.map((r, i) => (
                      <li
                        key={`${w.startUtc}-${w.tone}-${String(i)}`}
                        className="print-avoid border-l-2 border-border pl-3 text-sm text-muted-foreground"
                      >
                        <GlossaryText segments={seg(r)} />
                      </li>
                    )),
                  )}
                </ul>
              </div>
            ) : null}
          </Chevron>
        </section>
      ) : null}
      {p.popular ? (
        <section
          aria-labelledby={`${id}-popular`}
          className="flex flex-col gap-2"
          data-testid="pravasa-popular"
        >
          <h4 id={`${id}-popular`} className={SUBHEAD}>
            {p.popular.label.text}
          </h4>
          <ul className="flex flex-col gap-1.5">
            {p.popular.impact.map((i) => (
              <li key={i.id} className="text-base">
                <GlossaryText segments={seg(i)} />
              </li>
            ))}
          </ul>
          <Chevron summary={t('readings.popularChevron')} testId="pravasa-popular-why">
            <ul className="flex flex-col gap-1.5">
              {p.popular.findings.map((f) => (
                <li key={f.id} className="text-base leading-relaxed">
                  <GlossaryText segments={seg(f)} />
                </li>
              ))}
            </ul>
          </Chevron>
        </section>
      ) : null}
    </>
  );
}
