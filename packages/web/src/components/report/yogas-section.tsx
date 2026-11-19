import type {
  Result,
  YogaCheck,
  YogaFinding,
  YogaGroup,
  YogaId,
  YogaReport,
} from '@jyotir/predict/src/api';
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
        <h5 className="font-semibold">
          {f.name} <span lang="sa">({f.sanskrit})</span>
        </h5>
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

/** Consecutive findings of one group, in the report's (catalog) order. */
function byGroup(findings: readonly YogaFinding[]): [YogaGroup, YogaFinding[]][] {
  const out: [YogaGroup, YogaFinding[]][] = [];
  for (const f of findings) {
    const last = out[out.length - 1];
    if (last?.[0] === f.group) last[1].push(f);
    else out.push([f.group, [f]]);
  }
  return out;
}

function groupNote(group: YogaGroup): string | undefined {
  if (group === 'pravrajya') return t('yogas.groupNote.pravrajya');
  if (group === 'daridra') return t('yogas.groupNote.daridra');
  return undefined;
}

/**
 * Findings under a heading per yoga group. Yogas marked common in the catalog (ADR 0027) come
 * last, in one block with a note that they occur in many charts.
 */
function FindingGroups({
  findings,
  common,
  heading: Heading,
  testId,
}: {
  findings: readonly YogaFinding[];
  common: ReadonlySet<YogaId>;
  heading: 'h4' | 'h5';
  testId?: string;
}) {
  const main = findings.filter((f) => !common.has(f.id));
  const rest = findings.filter((f) => common.has(f.id));
  return (
    <div className="flex flex-col gap-3" data-testid={testId}>
      {byGroup(main).map(([group, fs]) => {
        const note = groupNote(group);
        return (
          <section key={group} data-yoga-group={group}>
            <Heading className="font-serif text-lg font-semibold">
              {t(`yogas.group.${group}`)}
            </Heading>
            {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
            <ul className="divide-y divide-border">
              {fs.map((f) => (
                <Finding key={f.key} f={f} />
              ))}
            </ul>
          </section>
        );
      })}
      {rest.length > 0 ? (
        <section data-testid="yogas-common">
          <Heading className="font-serif text-lg font-semibold">{t('yogas.common.title')}</Heading>
          <p className="text-sm text-muted-foreground">{t('yogas.common.note')}</p>
          <ul className="divide-y divide-border">
            {rest.map((f) => (
              <Finding key={f.key} f={f} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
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
      <Card id="yogas" className="scroll-mt-4" data-testid="yogas">
        <CardHeader>
          <CardTitle as="h3">{t('yogas.title')}</CardTitle>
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
  const common = new Set(
    report.checked.filter((c) => c.definition.common === true).map((c) => c.definition.id),
  );
  return (
    <Card id="yogas" className="scroll-mt-4" data-testid="yogas">
      <CardHeader>
        <CardTitle as="h3">{t('yogas.title')}</CardTitle>
        <CardDescription>{t('yogas.note')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {timeUnknown ? (
          <Alert tone="info" data-testid="yogas-time-unknown">
            {t('yogas.timeUnknown')}
          </Alert>
        ) : null}
        {report.found.length > 0 ? (
          <FindingGroups
            findings={report.found}
            common={common}
            heading="h4"
            testId="yogas-found"
          />
        ) : (
          <p className="text-sm" data-testid="yogas-none">
            {t('yogas.none')}
          </p>
        )}
        {report.timeDependent.length > 0 ? (
          <div className="flex flex-col gap-1" data-testid="yogas-time-dependent">
            <h4 className="font-serif text-lg font-semibold">{t('yogas.timeDependent.title')}</h4>
            <p className="text-sm text-muted-foreground">{t('yogas.timeDependent.note')}</p>
            <FindingGroups findings={report.timeDependent} common={common} heading="h5" />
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
