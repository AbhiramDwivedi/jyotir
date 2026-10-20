import type { FullFacts } from '@jyotir/predict/src/api';
import {
  describeEvent,
  fmtClock,
  fmtLocal,
  lagnaSegments,
  listedEvents,
} from '../../lib/report-model';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

/** What changes inside the possible birth-time window, and when (plan section 7). */
export function UncertaintyPanel({ facts, birthDate }: { facts: FullFacts; birthDate: string }) {
  const u = facts.uncertainty;
  const events = listedEvents(facts);
  const dashaCurrent = facts.changes.length - events.length;
  const segs = lagnaSegments(facts);
  const bal = u.dashaBalance;
  return (
    <Card data-testid="uncertainty">
      <CardHeader>
        <CardTitle>Birth-time uncertainty</CardTitle>
        <CardDescription>
          Possible birth times: {fmtLocal(u.windowLocal[0])} to {fmtLocal(u.windowLocal[1])} (local
          time). Facts that change inside this window are listed below; nothing is assumed.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {segs.length > 1 ? (
          <div>
            <h3 className="mb-1 text-base font-semibold">Lagna by birth time</h3>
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
          <h3 className="mb-1 text-base font-semibold">Changes within the window</h3>
          {events.length === 0 ? (
            <p className="text-sm">No chart fact changes inside the window.</p>
          ) : (
            <ul className="list-disc pl-5 text-sm" data-testid="boundary-events">
              {events.map((e) => (
                <li key={`${e.kind}-${e.graha ?? ''}-${e.atUtc}`}>{describeEvent(e, birthDate)}</li>
              ))}
            </ul>
          )}
          {dashaCurrent > 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              The current dasha sub-period also shifts {dashaCurrent} times across the window.
            </p>
          ) : null}
        </div>
        <p className="text-sm">
          Dasha balance at birth: {bal.yearsMin.toFixed(2)}–{bal.yearsMax.toFixed(2)} years of{' '}
          {bal.lords.join(' / ')} mahadasha.
        </p>
      </CardContent>
    </Card>
  );
}
