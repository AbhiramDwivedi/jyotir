import type { FullFacts } from '@jyotir/predict/src/api';
import {
  countEvents,
  describeEvent,
  fmtClock,
  fmtLocal,
  lagnaSegments,
  listedEvents,
} from '../../lib/report-model';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { t } from '../../i18n';

/** What changes inside the possible birth-time window, and when (plan section 7). */
export function UncertaintyPanel({ facts, birthDate }: { facts: FullFacts; birthDate: string }) {
  const u = facts.uncertainty;
  const events = listedEvents(facts);
  const dashaCurrent = countEvents(facts, ['dasha-current']);
  const detail = countEvents(facts, ['varga-sign', 'bphs-day']);
  const otherDasha = countEvents(facts, ['dasha-other-current']);
  const segs = lagnaSegments(facts);
  const bal = u.dashaBalance;
  return (
    <Card id="uncertainty" className="scroll-mt-4" data-testid="uncertainty">
      <CardHeader>
        <CardTitle as="h3">{t('unc.title')}</CardTitle>
        <CardDescription>
          {t('unc.window', { from: fmtLocal(u.windowLocal[0]), to: fmtLocal(u.windowLocal[1]) })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {segs.length > 1 ? (
          <div>
            <h4 className="mb-1 font-serif text-lg font-semibold">{t('unc.lagnaByTime')}</h4>
            <ul className="text-sm">
              {segs.map((s) => (
                <li key={s.fromLocal}>
                  {fmtClock(s.fromLocal)}–{fmtClock(s.toLocal)}: <strong>{s.sign}</strong>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <h4 className="mb-1 font-serif text-lg font-semibold">{t('unc.changes')}</h4>
          {events.length === 0 ? (
            <p className="text-sm">{t('unc.noChanges')}</p>
          ) : (
            <ul className="list-disc pl-5 text-sm" data-testid="boundary-events">
              {events.map((e) => (
                <li key={`${e.kind}-${e.graha ?? ''}-${e.atUtc}`}>{describeEvent(e, birthDate)}</li>
              ))}
            </ul>
          )}
          {dashaCurrent > 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('unc.dashaShifts', { n: dashaCurrent })}
            </p>
          ) : null}
          {otherDasha > 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('unc.otherDashaShifts', { n: otherDasha })}
            </p>
          ) : null}
          {detail > 0 ? (
            <p className="mt-2 text-sm text-muted-foreground" data-testid="detail-shifts">
              {t('unc.detailShifts', { n: detail })}
            </p>
          ) : null}
        </div>
        <p className="text-sm">
          {t('unc.balance', {
            min: bal.yearsMin.toFixed(2),
            max: bal.yearsMax.toFixed(2),
            lords: bal.lords.join(' / '),
          })}
        </p>
      </CardContent>
    </Card>
  );
}
