'use client';

import type { Period, Result, SaturnMoonSpan, TransitReport } from '@jyotir/predict/src/api';
import { SIGNS } from '@jyotir/predict/src/api';
import { useState } from 'react';
import {
  dashaChanges,
  fmtInstant,
  fmtInstantBounds,
  lordChain,
  zonedMidnightMs,
  type Zone,
} from '../../lib/dasha-view';
import {
  buildTimeline,
  ingressText,
  housesPhrase,
  saturnStatus,
  sadeSatiSpans,
  slowPlanetRows,
  stationText,
} from '../../lib/year-view';
import { fmtDate } from '../../lib/report-model';
import { Alert } from '../ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { DashaChanges } from './dasha-changes';
import { t } from '../../i18n';

const kindLabel = (s: SaturnMoonSpan): string => t(`year.kind.${s.kind}`);

function SpanDates({ span, zone }: { span: SaturnMoonSpan; zone: Zone }) {
  return (
    <span className="tabular-nums">
      {fmtInstant(span.fromUtc, zone)} – {fmtInstant(span.toUtc, zone)}
    </span>
  );
}

function SaturnCard({
  report,
  asOfMs,
  asOfIso,
  zone,
}: {
  report: TransitReport;
  asOfMs: number;
  asOfIso: string;
  zone: Zone;
}) {
  const status = saturnStatus(report, asOfMs);
  const sade = sadeSatiSpans(report);
  const seg = status.current?.segment;
  return (
    <Card data-testid="saturn-status">
      <CardHeader>
        <CardTitle as="h3">{t('year.saturn.title')}</CardTitle>
        <CardDescription>{t('year.saturn.note')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {status.current ? (
          <>
            <p data-testid="saturn-current">
              <span className="font-semibold">
                {t('year.saturn.running', { kind: kindLabel(status.current.span) })}
              </span>{' '}
              <SpanDates span={status.current.span} zone={zone} />
            </p>
            {seg ? (
              <p>
                {t('year.saturn.stay', {
                  phase: t(`year.phase.${seg.phase}`),
                  house: seg.houseFromMoon,
                  sign: SIGNS[seg.sign],
                  from: fmtInstant(seg.fromUtc, zone),
                  to: fmtInstant(seg.toUtc, zone),
                })}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p data-testid="saturn-none">
              <span className="font-semibold">
                {t('year.saturn.none', { date: fmtDate(asOfIso) })}
              </span>
            </p>
            {status.next ? (
              <p data-testid="saturn-next">
                {t('year.saturn.next', { kind: kindLabel(status.next) })}{' '}
                <SpanDates span={status.next} zone={zone} />
              </p>
            ) : null}
          </>
        )}
        {sade.length > 0 ? (
          <details data-testid="sade-sati-lifetime">
            <summary className="cursor-pointer text-sm font-medium">
              {t('year.saturn.lifetime', { n: sade.length })}
            </summary>
            <ol className="mt-2 flex flex-col gap-2">
              {sade.map((s) => (
                <li key={s.fromUtc} className="rounded border-l-4 border-border px-3 py-1.5">
                  <SpanDates span={s} zone={zone} />
                  <ul className="text-muted-foreground">
                    {(['rising', 'peak', 'setting'] as const).map((p) => {
                      const w = s.phases?.[p];
                      return w ? (
                        <li key={p}>
                          {t(`year.phase.${p}`)}: {fmtDate(w.fromUtc.slice(0, 10))} –{' '}
                          {fmtDate(w.toUtc.slice(0, 10))}
                        </li>
                      ) : null;
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * "This year and next": the running dasha (with the as-of control), Saturn's status, a
 * chronological timeline of dasha changes, transit ingresses and stations, and where the slow
 * planets are now.
 */
export function YearSection({
  periods,
  current,
  asOfIso,
  zone,
  min,
  max,
  onAsOfChange,
  transits,
}: {
  periods: readonly Period[];
  current: readonly [Period, Period, Period];
  asOfIso: string;
  zone: Zone;
  min: string;
  max: string;
  onAsOfChange?: ((iso: string) => void) | undefined;
  /** The worker's transits for the as-of window; absent or failed shows the dasha list alone. */
  transits: Result<TransitReport> | undefined;
}) {
  const [fast, setFast] = useState(false);
  const report = transits?.ok ? transits.value : undefined;
  const y = Number(asOfIso.slice(0, 4));
  const asOfMs = zonedMidnightMs(
    y,
    Number(asOfIso.slice(5, 7)),
    Number(asOfIso.slice(8, 10)),
    zone,
  );
  const changes = dashaChanges(periods, asOfIso, zone, min);
  const items = buildTimeline(changes, report).filter(
    (i) => fast || i.kind !== 'ingress' || !i.fast,
  );
  const varies = report?.natal.moonSignVaries === true || report?.natal.lagnaSignVaries === true;
  const rows = report ? slowPlanetRows(report, asOfMs) : [];

  return (
    <section
      id="year"
      aria-labelledby="year-heading"
      className="print-section report-section flex flex-col gap-4"
      data-testid="year-section"
    >
      <div className="flex flex-col gap-1">
        <h2 id="year-heading" className="font-serif text-2xl font-semibold sm:text-3xl">
          {t('year.heading', { from: y, to: y + 1 })}
        </h2>
        <p className="text-sm text-muted-foreground">{t('year.note')}</p>
      </div>

      {transits !== undefined && !transits.ok ? (
        <Alert tone="warning" data-testid="transits-failed">
          {t('year.failed')}
        </Alert>
      ) : null}
      {varies ? (
        <Alert tone="warning" data-testid="transits-segmented">
          {t('year.varies')}
        </Alert>
      ) : null}

      <DashaChanges
        periods={periods}
        current={current}
        asOfIso={asOfIso}
        zone={zone}
        min={min}
        max={max}
        onAsOfChange={onAsOfChange}
        list={report === undefined}
      />

      {report ? (
        <>
          <SaturnCard report={report} asOfMs={asOfMs} asOfIso={asOfIso} zone={zone} />

          <Card data-testid="year-timeline">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle as="h3">{t('year.timeline.title')}</CardTitle>
                <CardDescription>{t('year.timeline.note')}</CardDescription>
              </div>
              <label className="no-print flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={fast}
                  data-testid="fast-toggle"
                  onChange={(e) => {
                    setFast(e.target.checked);
                  }}
                />
                {t('year.timeline.fast')}
              </label>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-1.5">
                {items.map((it) => (
                  <li
                    key={`${it.kind}-${String(it.atMs)}-${
                      it.kind === 'dasha'
                        ? it.change.level
                        : it.kind === 'ingress'
                          ? it.ingress.graha
                          : it.station.graha
                    }`}
                    data-kind={it.kind}
                    className={
                      'flex flex-col gap-0.5 rounded border-l-4 px-3 py-1.5 text-sm sm:flex-row sm:justify-between sm:gap-4 ' +
                      (it.kind === 'dasha'
                        ? it.change.level === 'MD'
                          ? 'border-primary bg-primary/10 font-semibold'
                          : 'border-accent-foreground/60 bg-accent'
                        : it.kind === 'ingress'
                          ? 'border-secondary-foreground/40 bg-secondary/40'
                          : 'border-border')
                    }
                  >
                    <span className="tabular-nums">
                      {it.kind === 'dasha'
                        ? fmtInstantBounds(it.change.at, zone)
                        : fmtInstant(new Date(it.atMs).toISOString(), zone)}
                    </span>
                    <span>
                      {it.kind === 'dasha'
                        ? t('report.changes.change', {
                            level: t(`dasha.level.${it.change.level}`),
                            from: lordChain(it.change.from),
                            to: lordChain(it.change.to),
                          })
                        : it.kind === 'ingress'
                          ? ingressText(it.ingress)
                          : stationText(it.station)}
                    </span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card data-testid="slow-planets">
            <CardHeader>
              <CardTitle as="h3">{t('year.slow.title', { date: fmtDate(asOfIso) })}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-sm">
                  <caption className="sr-only">{t('year.slow.caption')}</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('planets.planet')}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('planets.sign')}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('year.slow.houses')}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('planets.retro')}
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        {t('year.slow.until')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.graha} className="border-b border-border last:border-0">
                        <th scope="row" className="py-2 pr-3 text-left font-semibold">
                          {r.graha}
                        </th>
                        <td className="py-2 pr-3">{SIGNS[r.segment.sign]}</td>
                        <td className="py-2 pr-3">
                          {housesPhrase(r.segment.houseFromLagna, r.segment.houseFromMoon)}
                        </td>
                        <td className="py-2 pr-3">
                          {r.retro ? t('year.slow.yes') : t('year.slow.no')}
                        </td>
                        <td className="py-2 tabular-nums">{fmtInstant(r.segment.toUtc, zone)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </section>
  );
}
