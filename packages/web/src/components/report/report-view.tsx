'use client';

import type {
  Diagnostic,
  FullFacts,
  Result,
  TransitReport,
  YogaReport,
} from '@jyotir/predict/src/api';
import { NAKSHATRAS, SIGNS } from '@jyotir/predict/src/api';
import { useState } from 'react';
import {
  changingPositions,
  chartModel,
  currentOptions,
  dashaTree,
  displayInstant,
  fmtBalance,
  fmtClock,
  fmtDate,
  fmtLocal,
  fmtOffset,
  lagnaRow,
  notices,
  houseRows,
  planetRows,
  segmentAt,
  utcToLocalIso,
  type Notice,
} from '../../lib/report-model';
import { LMT, type ShareV1 } from '../../lib/share-link';
import { strengthModel } from '../../lib/strength-model';
import { bphsModel } from '../../lib/bphs-model';
import { ChartView, type ChartStyle } from '../chart/chart-view';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { dashaCycleEnd } from '../../lib/birth-form';
import type { Zone } from '../../lib/dasha-view';
import { HousesTable } from './houses-table';
import { YearSection } from './year-section';
import { StrengthSection } from './strength-section';
import { BphsSection } from './bphs-section';
import { PlacementsSection } from './placements-section';
import { YogasSection } from './yogas-section';
import { DashaTimeline } from './dasha-timeline';
import { OtherDashas } from './other-dashas';
import { otherDashaModel } from '../../lib/other-dasha-model';
import { KeyValue } from './key-value';
import { Notices } from './notices';
import { ReportIndex } from './report-index';
import { reportToc } from '../../lib/report-toc';
import { PlanetTable } from './planet-table';
import { ShareCard } from './share-card';
import { UncertaintyPanel } from './uncertainty-panel';
import { SavePerson } from '../people/save-person';
import { PrintButton, PrintHeader } from '../print/print-button';
import type { ReadingResult } from '../../lib/engine-client';
import { GlossaryList } from '../readings/glossary-list';
import { Readings } from '../readings/readings';
import { Alert } from '../ui/alert';
import { JumpLink } from '../ui/jump-link';
import { t } from '../../i18n';

export function accuracyBadge(s: ShareV1): string {
  if (s.timeAccuracy === 'exact') return t('report.exact');
  if (s.timeAccuracy === 'unknown') return t('report.unknownTime');
  return t('report.window', { n: s.timeAccuracy.plusMinusMin });
}

function zoneText(s: ShareV1, f: FullFacts): string {
  const off = `UTC${fmtOffset(f.resolved.offsetSec)}`;
  if (s.offsetOverride !== undefined) return t('report.zone.offset', { off });
  if (s.tz === LMT) return t('report.zone.lmt', { off });
  return t('report.zone.tz', { tz: s.tz, off, version: f.resolved.tzdbVersion });
}

/** "14 Nov 1889, 23:30 · Prayagraj, Uttar Pradesh, India" */
export function birthLine(share: ShareV1): string {
  const place = share.place ?? `${share.lat.toFixed(4)}, ${share.lon.toFixed(4)}`;
  return `${fmtDate(share.localDate)}${share.localTime !== undefined ? `, ${share.localTime}` : ''} · ${place}`;
}

/**
 * The footer's version line: "Engine 0.6.0 · Content 0.4.1-r5 · Swiss Ephemeris ... · fingerprint
 * ...". The engine version is semver (ADR 0014); the content version is the report catalog's own
 * -rN series, shown without its "<locale>@" prefix, and only when readings were built.
 */
export function provenanceLine(facts: FullFacts, contentVersion?: string): string {
  const engine = facts.provenance.engineVersion;
  const versions =
    contentVersion === undefined
      ? t('report.provenance.engine', { engine })
      : t('report.provenance.engineContent', {
          engine,
          content: contentVersion.replace(/^[a-z-]+@/i, ''),
        });
  return t('report.provenance', {
    versions,
    se: facts.provenance.seVersion,
    tzdb:
      facts.resolved.offsetSource === 'tzdb'
        ? facts.provenance.tzdbVersion
        : t('report.tzdbNotUsed'),
    // "north-indian@1" -> "north-indian v1" (reader text carries no "@" locators)
    profile: facts.provenance.profile.replace(/@(\d+)$/, ' v$1'),
    fingerprint: facts.provenance.fingerprint,
  });
}

export function ReportView({
  share,
  facts,
  diagnostics,
  reading,
  transits,
  yogas,
  extraNotices = [],
  onAsOfChange,
}: {
  share: ShareV1;
  facts: FullFacts;
  diagnostics: readonly Diagnostic[];
  /** The readings built in the worker; absent while a caller has only facts. */
  reading?: ReadingResult | undefined;
  /** The worker's transits for the as-of window (absent while a caller has only facts). */
  transits?: Result<TransitReport> | undefined;
  /** The worker's yoga report; absent (a caller with only facts, or a failed detector) hides the section. */
  yogas?: Result<YogaReport> | undefined;
  /** Notices from the page itself (e.g. an as-of date moved into the dasha cycle). */
  extraNotices?: readonly Notice[];
  /** Re-render the report for another as-of date (the page updates the link); no control without it. */
  onAsOfChange?: (asOf: string) => void;
}) {
  const [style, setStyle] = useState<ChartStyle>('north');
  const at = displayInstant(facts);
  const moonSign = segmentAt(facts.planets.Moon, at).value.sign;
  const lagna = lagnaRow(facts, at);
  const panchang = segmentAt(facts.panchang, at).value;
  const avakhada = segmentAt(facts.avakhada, at).value;
  const off = facts.resolved.offsetSec;
  const localSunrise = utcToLocalIso(panchang.sunriseUtc, off);
  const timeKnown = share.timeAccuracy !== 'unknown';
  const atLocal = fmtClock(utcToLocalIso(at, off));
  const changing = timeKnown ? [] : changingPositions(facts);
  const options = currentOptions(facts);
  const asOfText = fmtDate(share.asOf);
  const periodsSeg = segmentAt(facts.dasha.periods, at);
  const balance = fmtBalance(segmentAt(facts.dasha.balance, at).value);
  const window = facts.uncertainty.window;
  // Dates are shown in the birth place's zone: its IANA name when the chart used one (so later
  // DST rules apply), else the fixed offset the chart was cast with.
  const zone: Zone =
    share.offsetOverride !== undefined || share.tz === LMT
      ? {
          offsetSec: off,
          label: share.tz === LMT && share.offsetOverride === undefined ? 'LMT' : undefined,
        }
      : { tz: share.tz, offsetSec: off };
  const currentNow = segmentAt(facts.dasha.currentAsOf, at).value;

  return (
    <article className="flex flex-col gap-6" data-testid="report">
      <PrintHeader
        title={share.name ?? t('report.birthChart')}
        details={`${birthLine(share)} · ${accuracyBadge(share)} · ${zoneText(share, facts)}`}
      />
      <header className="screen-only flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          {share.name ?? t('report.birthChart')}
        </h1>
        <p className="text-base">{birthLine(share)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={share.timeAccuracy === 'exact' ? 'secondary' : 'warning'}>
            {accuracyBadge(share)}
          </Badge>
          <Badge variant="outline">{t('report.dashaAsOf', { date: fmtDate(share.asOf) })}</Badge>
          {lagna ? (
            <Badge variant="outline">{t('report.lagnaBadge', { sign: lagna.sign })}</Badge>
          ) : null}
          <Badge variant="outline">{t('report.moonBadge', { sign: SIGNS[moonSign] })}</Badge>
        </div>
        <div className="no-print flex flex-wrap items-start gap-3 pt-1">
          <SavePerson share={share} />
          <PrintButton />
        </div>
      </header>

      <Notices items={[...extraNotices, ...notices(diagnostics)]} />

      <ReportIndex
        items={reportToc({
          report: reading?.ok ? reading.report : undefined,
          year: Number(share.asOf.slice(0, 4)),
          uncertain: share.timeAccuracy !== 'exact',
          hasLagna: lagna !== undefined,
          hasYogas: yogas !== undefined,
          hasGlossary: reading?.ok === true && reading.glossary.length > 0,
        })}
      />

      {reading?.ok ? (
        <Readings
          report={reading.report}
          glossary={reading.glossary}
          timeExact={share.timeAccuracy === 'exact'}
        />
      ) : reading ? (
        <Alert tone="warning" data-testid="readings-failed">
          {t('readings.failed')}
        </Alert>
      ) : null}

      <YearSection
        periods={periodsSeg.value}
        current={currentNow}
        asOfIso={share.asOf}
        zone={zone}
        min={share.localDate}
        max={dashaCycleEnd(share.localDate)}
        onAsOfChange={onAsOfChange}
        transits={transits}
      />

      <section
        id="chart-details"
        aria-labelledby="appendix-heading"
        className="print-section print-appendix report-section flex flex-col gap-6"
        data-testid="chart-details"
      >
        <div className="flex flex-col gap-1">
          <h2 id="appendix-heading" className="font-serif text-2xl font-semibold sm:text-3xl">
            {t('readings.appendix')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('readings.appendixNote')}</p>
          <p className="text-sm text-muted-foreground" data-testid="method-line">
            {t('report.method', { zone: zoneText(share, facts), utc: facts.resolved.utc })}
          </p>
        </div>

        {share.timeAccuracy !== 'exact' ? (
          <UncertaintyPanel facts={facts} birthDate={share.localDate} />
        ) : null}

        <Card id="charts" className="scroll-mt-4">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle as="h3">{t('report.charts')}</CardTitle>
              <CardDescription>
                {timeKnown
                  ? share.timeAccuracy === 'exact'
                    ? t('report.charts.exact')
                    : t('report.charts.window')
                  : t('report.charts.unknown')}
              </CardDescription>
            </div>
            <div role="group" aria-label={t('report.chartStyle')} className="no-print flex gap-1">
              {(['north', 'south'] as const).map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={style === s ? 'default' : 'outline'}
                  aria-pressed={style === s}
                  onClick={() => {
                    setStyle(s);
                  }}
                >
                  {s === 'north' ? t('chart.north') : t('chart.south')}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2 md:mx-auto md:w-1/2" data-testid="chart-D1">
              <ChartView model={chartModel(facts, 'D1', at)} style={style} moonSign={moonSign} />
            </div>
            {facts.vargas.D7 ? (
              <div data-testid="chart-D7">
                <ChartView model={chartModel(facts, 'D7', at)} style={style} moonSign={moonSign} />
              </div>
            ) : null}
            <div data-testid="chart-D9">
              <ChartView model={chartModel(facts, 'D9', at)} style={style} moonSign={moonSign} />
            </div>
            <div data-testid="chart-D10">
              <ChartView model={chartModel(facts, 'D10', at)} style={style} moonSign={moonSign} />
            </div>
          </CardContent>
        </Card>

        <Card id="planets" className="scroll-mt-4">
          <CardHeader>
            <CardTitle as="h3">{t('report.planets')}</CardTitle>
            <CardDescription data-testid="planets-note">
              {timeKnown
                ? t('report.planets.stated', { time: share.localTime ?? atLocal })
                : changing.length > 0
                  ? t('report.planets.unknown', { time: atLocal, list: changing.join('; ') })
                  : t('report.planets.unknownSteady', { time: atLocal })}
              {timeKnown ? null : (
                <>
                  {' '}
                  <JumpLink
                    to="uncertainty"
                    className="no-print text-primary underline underline-offset-2"
                  >
                    {t('report.seeUncertainty')}
                  </JumpLink>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PlanetTable rows={planetRows(facts, at)} lagna={lagna} />
          </CardContent>
        </Card>

        {lagna ? (
          <Card id="houses" className="scroll-mt-4">
            <CardHeader>
              <CardTitle as="h3">{t('houses.title')}</CardTitle>
              <CardDescription>{t('houses.note')}</CardDescription>
            </CardHeader>
            <CardContent>
              <HousesTable rows={houseRows(facts, at)} />
            </CardContent>
          </Card>
        ) : null}

        {yogas ? <YogasSection yogas={yogas} /> : null}

        {reading?.ok ? <PlacementsSection placements={reading.report.placements} /> : null}

        <StrengthSection model={strengthModel(facts, at)} />

        <BphsSection model={bphsModel(facts, at)} />

        <Card id="dasha" className="scroll-mt-4">
          <CardHeader>
            <CardTitle as="h3">{t('report.dasha')}</CardTitle>
            <CardDescription>
              {t('report.dasha.note')}{' '}
              <span className="screen-only">{t('report.dasha.openHint')}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {facts.dasha.periods.length > 1 ? (
              <p className="text-sm" data-testid="dasha-periods-for">
                {t('report.dasha.periodsFor', {
                  from: fmtLocal(utcToLocalIso(periodsSeg.fromUtc, off)),
                  to: fmtLocal(utcToLocalIso(periodsSeg.toUtc, off)),
                })}
              </p>
            ) : null}
            {options.md.length > 1 ? (
              <p className="text-sm font-medium" data-testid="dasha-current-depends">
                {t('report.dasha.currentDepends', {
                  date: asOfText,
                  lords: options.md
                    .map((l) => t('dasha.md', { lord: l }))
                    .join(` ${t('compat.or')} `),
                })}{' '}
                <JumpLink
                  to="uncertainty"
                  className="no-print text-primary underline underline-offset-2"
                >
                  {t('report.seeUncertainty')}
                </JumpLink>
              </p>
            ) : options.mdAd.length > 1 ? (
              <p className="text-sm font-medium" data-testid="dasha-current-depends">
                {t('report.dasha.adDepends', {
                  date: asOfText,
                  list: options.mdAd.join(`, `),
                })}
              </p>
            ) : null}
            <details open data-testid="dasha-full-cycle">
              <summary className="cursor-pointer pb-2 text-sm font-medium">
                {t('report.dasha.fullCycle')}
              </summary>
              <DashaTimeline
                tree={dashaTree(facts, at)}
                current={facts.dasha.currentAsOf.map((s) => s.value)}
                asOf={asOfText}
                birthWindow={window}
                balance={balance}
                zone={zone}
              />
            </details>
            <OtherDashas model={otherDashaModel(facts, at)} />
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card id="panchang" className="scroll-mt-4">
            <CardHeader>
              <CardTitle as="h3">{t('report.panchang')}</CardTitle>
            </CardHeader>
            <CardContent>
              <KeyValue
                caption={t('report.panchang')}
                rows={[
                  [
                    t('report.tithi'),
                    t('report.tithiValue', {
                      tithi: panchang.tithiName,
                      paksha:
                        panchang.tithi.paksha === 'shukla'
                          ? t('report.shukla')
                          : t('report.krishna'),
                    }),
                  ],
                  [t('report.vara'), panchang.vara],
                  [t('report.nakshatra'), NAKSHATRAS[panchang.nakshatra.index]],
                  [t('report.yoga'), panchang.yogaName],
                  [t('report.karana'), panchang.karana.name],
                  [t('report.sunrise'), fmtLocal(localSunrise)],
                ]}
              />
            </CardContent>
          </Card>
          <Card id="avakhada" className="scroll-mt-4">
            <CardHeader>
              <CardTitle as="h3">{t('report.avakhada')}</CardTitle>
            </CardHeader>
            <CardContent>
              <KeyValue
                caption={t('report.avakhada.caption')}
                rows={[
                  [
                    t('report.rashi'),
                    t('report.rashiValue', {
                      sign: SIGNS[avakhada.rashi],
                      lord: avakhada.rashiLord,
                    }),
                  ],
                  [
                    t('report.nakshatra'),
                    t('report.nakshatraValue', {
                      nakshatra: NAKSHATRAS[avakhada.nakshatra],
                      pada: avakhada.pada,
                      lord: avakhada.nakshatraLord,
                    }),
                  ],
                  [t('report.varna'), avakhada.varna],
                  [t('report.vashya'), avakhada.vashya],
                  [t('report.yoni'), avakhada.yoni],
                  [t('report.gana'), avakhada.gana],
                  [t('report.nadi'), avakhada.nadi],
                ]}
              />
            </CardContent>
          </Card>
        </div>
      </section>

      {reading?.ok && reading.glossary.length > 0 ? (
        <section
          id="glossary"
          aria-labelledby="glossary-heading"
          className="print-section report-section flex flex-col gap-3"
          data-testid="glossary"
        >
          <h2 id="glossary-heading" className="font-serif text-2xl font-semibold sm:text-3xl">
            {t('glossary.heading')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('glossary.intro')}</p>
          <GlossaryList entries={reading.glossary} />
        </section>
      ) : null}

      <ShareCard share={share} />

      <footer className="text-sm text-muted-foreground print-keep" data-testid="provenance">
        {provenanceLine(facts, reading?.ok ? reading.report.contentVersion : undefined)}
      </footer>
    </article>
  );
}
