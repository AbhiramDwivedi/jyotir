'use client';

import type { Diagnostic, FullFacts } from '@jyotir/predict/src/api';
import { NAKSHATRAS, SIGNS } from '@jyotir/predict/src/api';
import { useState } from 'react';
import {
  chartModel,
  dashaTree,
  displayInstant,
  fmtDate,
  fmtLocal,
  fmtOffset,
  lagnaRow,
  notices,
  planetRows,
  segmentAt,
  utcToLocalIso,
} from '../../lib/report-model';
import { LMT, type ShareV1 } from '../../lib/share-link';
import { ChartView, type ChartStyle } from '../chart/chart-view';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { DashaTimeline } from './dasha-timeline';
import { KeyValue } from './key-value';
import { Notices } from './notices';
import { PlanetTable } from './planet-table';
import { ReadingsPlaceholder } from './readings-placeholder';
import { ShareCard } from './share-card';
import { UncertaintyPanel } from './uncertainty-panel';

function accuracyBadge(s: ShareV1): string {
  if (s.timeAccuracy === 'exact') return 'Exact time';
  if (s.timeAccuracy === 'unknown') return 'Time unknown';
  return `Time ± ${String(s.timeAccuracy.plusMinusMin)} min`;
}

function zoneText(s: ShareV1, f: FullFacts): string {
  const off = `UTC${fmtOffset(f.resolved.offsetSec)}`;
  if (s.offsetOverride !== undefined) return `${off} (offset entered)`;
  if (s.tz === LMT) return `${off} (local mean time)`;
  return `${s.tz}, ${off} (tzdata ${f.resolved.tzdbVersion})`;
}

export function ReportView({
  share,
  facts,
  diagnostics,
}: {
  share: ShareV1;
  facts: FullFacts;
  diagnostics: readonly Diagnostic[];
}) {
  const [style, setStyle] = useState<ChartStyle>('north');
  const at = displayInstant(facts);
  const moonSign = segmentAt(facts.planets.Moon, at).value.sign;
  const lagna = lagnaRow(facts, at);
  const current = segmentAt(facts.dasha.currentAsOf, at).value;
  const panchang = segmentAt(facts.panchang, at).value;
  const avakhada = segmentAt(facts.avakhada, at).value;
  const off = facts.resolved.offsetSec;
  const localSunrise = utcToLocalIso(panchang.sunriseUtc, off);
  const timeKnown = share.timeAccuracy !== 'unknown';
  const place = share.place ?? `${share.lat.toFixed(4)}, ${share.lon.toFixed(4)}`;

  return (
    <article className="flex flex-col gap-6" data-testid="report">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          {share.name ?? 'Birth chart'}
        </h1>
        <p className="text-base">
          {fmtDate(share.localDate)}
          {share.localTime !== undefined ? `, ${share.localTime}` : ''} · {place}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={share.timeAccuracy === 'exact' ? 'secondary' : 'warning'}>
            {accuracyBadge(share)}
          </Badge>
          <Badge variant="outline">Dasha as of {fmtDate(share.asOf)}</Badge>
          {lagna ? <Badge variant="outline">Lagna {lagna.sign}</Badge> : null}
          <Badge variant="outline">Moon {SIGNS[moonSign]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {zoneText(share, facts)} · UTC {facts.resolved.utc} · sidereal, Lahiri ayanamsa,
          whole-sign houses, mean node
        </p>
      </header>

      <ReadingsPlaceholder />

      <Notices items={notices(diagnostics)} />

      {share.timeAccuracy !== 'exact' ? (
        <UncertaintyPanel facts={facts} birthDate={share.localDate} />
      ) : null}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Charts</CardTitle>
            <CardDescription>
              {timeKnown
                ? share.timeAccuracy === 'exact'
                  ? 'At the stated birth time.'
                  : 'At the stated birth time; see the uncertainty panel for changes.'
                : 'Without a birth time there is no lagna; planets are shown by sign.'}
            </CardDescription>
          </div>
          <div role="group" aria-label="Chart style" className="no-print flex gap-1">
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
                {s === 'north' ? 'North Indian' : 'South Indian'}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2 md:mx-auto md:w-1/2" data-testid="chart-D1">
            <ChartView model={chartModel(facts, 'D1', at)} style={style} moonSign={moonSign} />
          </div>
          <div data-testid="chart-D9">
            <ChartView model={chartModel(facts, 'D9', at)} style={style} moonSign={moonSign} />
          </div>
          <div data-testid="chart-D10">
            <ChartView model={chartModel(facts, 'D10', at)} style={style} moonSign={moonSign} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Planets</CardTitle>
        </CardHeader>
        <CardContent>
          <PlanetTable rows={planetRows(facts, at)} lagna={lagna} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vimshottari dasha</CardTitle>
          <CardDescription>
            Mahadashas from birth; open one to see its antardashas. Years of 365.25 days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DashaTimeline
            tree={dashaTree(facts, at)}
            current={current}
            asOf={fmtDate(share.asOf)}
            asOfIso={share.asOf}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Panchang at birth</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValue
              caption="Panchang at birth"
              rows={[
                [
                  'Tithi',
                  `${panchang.tithiName} (${panchang.tithi.paksha === 'shukla' ? 'Shukla' : 'Krishna'} paksha)`,
                ],
                ['Vara', panchang.vara],
                ['Nakshatra', NAKSHATRAS[panchang.nakshatra.index]],
                ['Yoga', panchang.yogaName],
                ['Karana', panchang.karana.name],
                ['Sunrise', fmtLocal(localSunrise)],
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Avakhada</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValue
              caption="Avakhada chakra"
              rows={[
                ['Rashi (Moon sign)', `${SIGNS[avakhada.rashi]} (lord ${avakhada.rashiLord})`],
                [
                  'Nakshatra',
                  `${NAKSHATRAS[avakhada.nakshatra]} pada ${String(avakhada.pada)} (lord ${avakhada.nakshatraLord})`,
                ],
                ['Varna', avakhada.varna],
                ['Vashya', avakhada.vashya],
                ['Yoni', avakhada.yoni],
                ['Gana', avakhada.gana],
                ['Nadi', avakhada.nadi],
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <ShareCard share={share} />

      <p className="text-sm text-muted-foreground">
        Engine {facts.provenance.engineVersion} · Swiss Ephemeris {facts.provenance.seVersion}{' '}
        (Moshier) · tzdata{' '}
        {facts.resolved.offsetSource === 'tzdb' ? facts.provenance.tzdbVersion : 'not used'} ·
        profile {facts.provenance.profile} · fingerprint {facts.provenance.fingerprint}
      </p>
    </article>
  );
}
