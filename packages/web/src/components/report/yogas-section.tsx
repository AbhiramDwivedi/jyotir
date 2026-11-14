import type { Result, YogaCheck, YogaFinding, YogaReport } from '@jyotir/predict/src/api';
import { t } from '../../i18n';
import { Alert } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

/** "Mars in house 10, Saturn in house 7", in the finding's own order. */
function placements(f: YogaFinding): string {
  return f.grahas
    .map((g, i) => t('yogas.placement', { graha: g, house: f.houses[i] ?? '' }))
    .join(', ');
}

function lordships(f: YogaFinding): string {
  // Rahu and Ketu rule no house: leave them out rather than print an empty list.
  return f.lordships
    .filter((l) => l.houses.length > 0)
    .map((l) =>
      l.houses.length === 1
        ? t('yogas.rulesOne', { graha: l.graha, house: l.houses[0] ?? '' })
        : t('yogas.rules', { graha: l.graha, houses: l.houses.join(' and ') }),
    )
    .join('; ');
}

function Source({ f }: { f: YogaFinding }) {
  const s = f.source;
  return (
    <span data-testid="yoga-source">
      {t('yogas.source', { text: s.text, locator: s.locator })}
      {s.locatorChecked ? null : (
        <>
          {' '}
          <Badge variant="warning" data-testid="yoga-unverified">
            {t('yogas.unverified')}
          </Badge>
        </>
      )}
    </span>
  );
}

function Finding({ f }: { f: YogaFinding }) {
  const lords = lordships(f);
  return (
    <li className="flex flex-col gap-1 py-3" data-testid="yoga-finding" data-yoga={f.key}>
      <div className="flex flex-wrap items-baseline gap-2">
        <h4 className="font-semibold">
          {f.name} <span lang="sa">({f.sanskrit})</span>
        </h4>
        {f.tradition === 'popular' ? (
          <Badge variant="outline" data-testid="yoga-popular">
            {t('yogas.popular')}
          </Badge>
        ) : null}
        {f.detailsVary ? (
          <Badge variant="warning" data-testid="yoga-varies">
            {t('yogas.varies')}
          </Badge>
        ) : null}
      </div>
      <p className="text-sm">{f.meaning}</p>
      <p className="text-sm text-muted-foreground">
        {placements(f)}. {t(`yogas.frame.${f.frame}`)}.
        {f.via.length > 0 ? ` ${t('yogas.via', { via: f.via.join(', ') })}` : ''}
        {lords ? ` ${lords}.` : ''}
      </p>
      <p className="text-xs text-muted-foreground">
        <Source f={f} />
      </p>
    </li>
  );
}

type Outcome = 'found' | 'timeDependent' | 'notFound' | 'partial' | 'notEvaluated';

function outcome(c: YogaCheck, report: YogaReport): Outcome {
  const id = c.definition.id;
  if (report.found.some((f) => f.id === id)) return 'found';
  if (report.timeDependent.some((f) => f.id === id)) return 'timeDependent';
  if (c.status === 'not-evaluated') return 'notEvaluated';
  return c.status === 'partial' ? 'partial' : 'notFound';
}

/**
 * "Yogas in your chart": the classical combinations the engine found, then those that depend on
 * the exact birth time, then a collapsed list of every combination checked. Wording stays
 * descriptive: it says what the texts read, not what will happen.
 */
export function YogasSection({ yogas }: { yogas: Result<YogaReport> }) {
  if (!yogas.ok) {
    return (
      <Card data-testid="yogas">
        <CardHeader>
          <CardTitle>{t('yogas.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert tone="warning" data-testid="yogas-failed">
            {t('yogas.failed')}
          </Alert>
        </CardContent>
      </Card>
    );
  }
  const report = yogas.value;
  const timeUnknown = yogas.diagnostics.some((d) => d.code === 'TIME_UNKNOWN');
  return (
    <Card data-testid="yogas">
      <CardHeader>
        <CardTitle>{t('yogas.title')}</CardTitle>
        <CardDescription>{t('yogas.note')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {timeUnknown ? (
          <Alert tone="info" data-testid="yogas-time-unknown">
            {t('yogas.timeUnknown')}
          </Alert>
        ) : null}
        {report.found.length > 0 ? (
          <ul className="divide-y divide-border" data-testid="yogas-found">
            {report.found.map((f) => (
              <Finding key={f.key} f={f} />
            ))}
          </ul>
        ) : (
          <p className="text-sm" data-testid="yogas-none">
            {t('yogas.none')}
          </p>
        )}
        {report.timeDependent.length > 0 ? (
          <div className="flex flex-col gap-1" data-testid="yogas-time-dependent">
            <h3 className="font-medium">{t('yogas.timeDependent.title')}</h3>
            <p className="text-sm text-muted-foreground">{t('yogas.timeDependent.note')}</p>
            <ul className="divide-y divide-border">
              {report.timeDependent.map((f) => (
                <Finding key={f.key} f={f} />
              ))}
            </ul>
          </div>
        ) : null}
        <details data-testid="yogas-checked">
          <summary className="cursor-pointer text-sm font-medium">
            {t('yogas.checked.summary', { n: report.checked.length })}
          </summary>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {report.checked.map((c) => {
              const o = outcome(c, report);
              return (
                <li key={c.definition.id} data-yoga-check={c.definition.id} data-outcome={o}>
                  {c.definition.name} ({c.definition.sanskrit}):{' '}
                  <span className="text-muted-foreground">{t(`yogas.outcome.${o}`)}</span>
                </li>
              );
            })}
          </ul>
        </details>
      </CardContent>
    </Card>
  );
}
