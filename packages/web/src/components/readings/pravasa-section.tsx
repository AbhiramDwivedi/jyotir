'use client';

import type { PravasaReport } from '@jyotir/predict/src/api';
import { Chevron } from '../ui/chevron';
import { t } from '../../i18n';

const SUBHEAD = 'text-sm font-semibold tracking-wide text-muted-foreground';

/**
 * The career card's "away from home" block (decision-tables.md section 11.7): the plain
 * paragraph and the current and next When lines; behind a chevron the findings, the other
 * periods and each period's reason; then the popular-tradition block, labelled as such. It
 * renders nothing when no rule fires, no period applies and no popular reading applies.
 */
export function PravasaSection({
  pravasa: p,
  headingId,
}: {
  pravasa: PravasaReport;
  headingId: string;
}) {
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
              {p.impact.text}
            </p>
          ) : null}
          {p.whenLead ? <p className="text-base">{p.whenLead.text}</p> : null}
          {shown.length > 0 ? (
            <ul className="flex flex-col gap-1.5" data-testid="pravasa-when">
              {shown.map((w) => (
                <li key={w.startUtc + w.tone} className="text-base" data-testid="pravasa-when-line">
                  {w.text.text}
                </li>
              ))}
            </ul>
          ) : null}
          <Chevron summary={t('readings.whyChevron')} testId="pravasa-why">
            {p.findings.length > 0 ? (
              <ul className="flex flex-col gap-1.5" data-testid="pravasa-findings">
                {p.findings.map((f) => (
                  <li key={f.id} className="text-base leading-relaxed">
                    {f.text}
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
                      {w.text.text}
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
                        {r.text}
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
                {i.text}
              </li>
            ))}
          </ul>
          <Chevron summary={t('readings.popularChevron')} testId="pravasa-popular-why">
            <ul className="flex flex-col gap-1.5">
              {p.popular.findings.map((f) => (
                <li key={f.id} className="text-base leading-relaxed">
                  {f.text}
                </li>
              ))}
            </ul>
          </Chevron>
        </section>
      ) : null}
    </>
  );
}
