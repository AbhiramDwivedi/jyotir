'use client';

import {
  BPHS_80_47,
  BPHS_80_48_49,
  DOSHA_RULES,
  POPULAR_LABEL,
  type AshtakootaResult,
  type KootaResult,
  type MangalDosha,
  type MangalMatch,
} from '@jyotir/predict/src/api';
import { t, tn, type MessageKey } from '../../i18n';
import {
  fmtScore,
  fmtSpan,
  type CompatModel,
  type MangalSpan,
  type PairView,
} from '../../lib/compat-model';
import { keepParenWithWord } from '../../lib/readings-model';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Chevron } from '../ui/chevron';

/** "MC 6.33" -> "Muhurta Chintamani 6.33": the work by name and the verse; no e-text locator. */
export const citeMc = (text: string, locator: string): string =>
  `${text} ${locator.replace(/^MC\s+/, '')}`;

/** Score of max as a bar (decorative) plus text. Never a percentage. */
function ScoreBar({ score, max }: { score: number; max: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden="true"
        className="h-2.5 w-28 overflow-hidden rounded-full bg-secondary sm:w-40"
        data-testid="score-bar"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${String((score / max) * 100)}%` }}
        />
      </div>
      <span className="text-sm font-semibold tabular-nums">
        {t('compat.scoreOf', { score: fmtScore(score), max })}
      </span>
    </div>
  );
}

function KootaRow({ k }: { k: KootaResult }) {
  return (
    <li className="flex flex-col gap-1.5 py-3" data-koota={k.koota}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{k.koota}</span>
        <ScoreBar score={k.score} max={k.max} />
      </div>
      <p className="text-sm">{keepParenWithWord(t('compat.reason', { detail: k.detail }))}</p>
      {k.dosha ? (
        <p className="text-sm" data-testid="raw-dosha">
          <Badge variant="warning" className="mr-2">
            {t('compat.doshaBadge')}
          </Badge>{' '}
          {keepParenWithWord(t('compat.doshaRule', { rule: DOSHA_RULES[k.koota] }))}
          {k.doshaCancelled ? ` ${t('compat.doshaCancelledNote')}` : ''}
        </p>
      ) : null}
    </li>
  );
}

function KootaList({ r }: { r: AshtakootaResult }) {
  return (
    <ul className="divide-y divide-border" data-testid="koota-list">
      {r.kootas.map((k) => (
        <KootaRow key={k.koota} k={k} />
      ))}
    </ul>
  );
}

function Exceptions({ r }: { r: AshtakootaResult }) {
  const found = r.kootas.flatMap((k) => k.exceptions);
  const unevaluated = r.kootas.flatMap((k) => k.unevaluated);
  const doshas = r.kootas.filter((k) => k.dosha).map((k) => k.koota);
  return (
    <div className="flex flex-col gap-3" data-testid="exceptions">
      <p className="text-sm">
        {doshas.length === 0
          ? t('compat.noDoshas')
          : t('compat.rawDoshas', { list: doshas.join(', ') })}
      </p>
      {found.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {found.map((e) => (
            <li
              key={`${e.id}-${e.koota}`}
              className="rounded-lg border border-border bg-secondary/40 p-3 text-sm"
              data-testid="exception"
            >
              <p className="font-semibold">
                {t('compat.exceptionTitle', {
                  koota: e.koota,
                  source: citeMc(e.source.text, e.source.locator),
                })}
              </p>
              <p>{t('compat.exceptionCondition', { condition: e.condition })}</p>
              <p className="text-muted-foreground">{t('compat.draft')}</p>
              {e.reading ? (
                <p className="mt-1" data-testid="interpretation-note">
                  <span className="font-semibold">{t('compat.interpretationNote')}</span>{' '}
                  {e.reading.note}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : doshas.length > 0 ? (
        <p className="text-sm">{t('compat.noExceptions')}</p>
      ) : null}
      {unevaluated.length > 0 ? (
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          {unevaluated.map((u) => (
            <li key={`${u.id}-${u.koota}`}>
              {t('compat.unevaluated', {
                koota: u.koota,
                reason: u.reason,
                source: citeMc(u.source.text, u.source.locator),
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function classicalText(d: MangalDosha): string {
  const c = d.classical;
  if (c.state === 'insufficient') return t('mangal.insufficient');
  const house = c.marsHouse ?? 0;
  if (!c.inMangalHouse) return t('mangal.notMangalHouse', { house });
  if (c.state === 'present') return t('mangal.present', { house });
  return t('mangal.cancelledBenefic', {
    house,
    benefics: [...c.beneficConjunct, ...c.beneficAspect].join(', '),
  });
}

function popularText(d: MangalDosha): string {
  return d.popular.present
    ? t('mangal.popularPresent', { frames: d.popular.frames.join(', ') })
    : t('mangal.popularAbsent');
}

function PersonMangal({
  name,
  spans,
  text,
}: {
  name: string;
  spans: readonly MangalSpan[];
  text: (d: MangalDosha) => string;
}) {
  const distinct = new Set(spans.map((s) => text(s.dosha)));
  return (
    <div className="text-sm">
      <span className="font-semibold">{name}: </span>
      {distinct.size === 1 && spans[0] ? (
        text(spans[0].dosha)
      ) : (
        <ul className="list-disc pl-5">
          {spans.map((s) => (
            <li key={s.fromLocal}>
              {t('compat.atTimes', { span: fmtSpan(s) })} {text(s.dosha)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const classicalPair = (m: MangalMatch): string =>
  ({
    none: t('mangal.pair.none'),
    'one-sided': t('mangal.pair.oneSided'),
    'cancelled-both': t('mangal.pair.both'),
    insufficient: t('mangal.pair.insufficient'),
  })[m.classical.state];

const popularPair = (m: MangalMatch): string =>
  ({
    none: t('mangal.popular.none'),
    'one-sided': t('mangal.popular.oneSided'),
    both: t('mangal.popular.both'),
  })[m.popular.state];

function Mangal({ model, names }: { model: CompatModel; names: readonly [string, string] }) {
  const { groom, bride, matches } = model.mangal;
  const definition = groom[0]?.dosha.popular.definition ?? '';
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card data-testid="mangal-classical">
        <CardHeader>
          <CardTitle>{t('mangal.classicalTitle')}</CardTitle>
          <CardDescription>
            {t('mangal.classicalRule', {
              locator: BPHS_80_47.locator,
              cancel: BPHS_80_48_49.locator,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <PersonMangal name={names[0]} spans={groom} text={classicalText} />
          <PersonMangal name={names[1]} spans={bride} text={classicalText} />
          <ul className="flex flex-col gap-1 text-sm font-medium">
            {[...new Map(matches.map((m) => [m.classical.state, m])).values()].map((m) => (
              <li key={m.classical.state}>{classicalPair(m)}</li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            {t('mangal.source', { locator: BPHS_80_47.locator })}
          </p>
        </CardContent>
      </Card>
      <Card data-testid="mangal-popular" className="border-dashed">
        <CardHeader>
          <CardTitle>{t('mangal.popularTitle')}</CardTitle>
          <CardDescription>
            <Badge variant="outline" className="mr-2">
              {POPULAR_LABEL}
            </Badge>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm">{t('mangal.popularDefinition', { definition })}</p>
          <PersonMangal name={names[0]} spans={groom} text={popularText} />
          <PersonMangal name={names[1]} spans={bride} text={popularText} />
          <ul className="flex flex-col gap-1 text-sm font-medium">
            {[...new Map(matches.map((m) => [m.popular.state, m])).values()].map((m) => (
              <li key={m.popular.state}>
                {popularPair(m)}
                {m.popular.note ? (
                  <span className="block font-normal text-muted-foreground">{m.popular.note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function PairDetail({ pair, names }: { pair: PairView; names: readonly [string, string] }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t('compat.moons', {
          groom: names[0],
          gn: pair.result.groom.nakshatra,
          gs: pair.result.groom.sign,
          bride: names[1],
          bn: pair.result.bride.nakshatra,
          bs: pair.result.bride.sign,
        })}
      </p>
      <KootaList r={pair.result} />
      <div className="rounded-lg border border-border p-3">
        <h3 className="mb-2 font-serif text-lg font-semibold">{t('compat.exceptionsTitle')}</h3>
        <Exceptions r={pair.result} />
      </div>
    </div>
  );
}

const and = (xs: readonly string[]): string =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1] ?? ''}`;

/** R2: what the doshas of one pair mean, in one or two plain sentences. */
function doshaPlain(r: AshtakootaResult): string {
  const dosha = r.kootas.filter((k) => k.dosha);
  if (dosha.length === 0) return t('compat.plain.noDosha');
  const stands = dosha.filter((k) => !k.doshaCancelled).map((k) => k.koota);
  const aside = dosha.filter((k) => k.doshaCancelled).map((k) => k.koota);
  if (stands.length === 0) return tn('compat.plain.setAside', aside.length, { list: and(aside) });
  const first = tn('compat.plain.stands', stands.length, { list: and(stands) });
  return aside.length === 0
    ? first
    : `${first} ${tn('compat.plain.alsoSetAside', aside.length, { list: and(aside) })}`;
}

const MANGAL_PLAIN = {
  none: 'compat.plain.mangal.none',
  'one-sided': 'compat.plain.mangal.oneSided',
  'cancelled-both': 'compat.plain.mangal.both',
  insufficient: 'compat.plain.mangal.insufficient',
} as const;
const POPULAR_PLAIN = {
  none: 'compat.plain.popular.none',
  'one-sided': 'compat.plain.popular.oneSided',
  both: 'compat.plain.popular.both',
} as const;

/** One plain line, or the lines for each birth time when they differ. */
function Plain({ lines, testId }: { lines: readonly string[]; testId: string }) {
  const unique = [...new Set(lines)];
  if (unique.length <= 1) return <p data-testid={testId}>{unique[0]}</p>;
  return (
    <div data-testid={testId}>
      <p>{t('compat.plain.depends')}</p>
      <ul className="list-disc pl-5">
        {unique.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

/** The line after the total, in the tiers of compat.plain.threshold: below 18, 18 to 24, 25 up. */
function scoreNote(total: number): MessageKey {
  if (total < 18) return 'compat.lowScore';
  return total < 25 ? 'compat.acceptableScore' : 'compat.goodScore';
}

/**
 * R2: the match in plain words first: what the score means, whether a dosha stands, and mangal
 * dosha by the classical rule and the popular count. The koota table, the exceptions and their
 * citations, and the mangal cards follow behind a chevron.
 */
function CompatImpact({ model }: { model: CompatModel }) {
  return (
    <div className="flex flex-col gap-2 text-base" data-testid="compat-impact">
      <p data-testid="compat-verdict-note">{t(scoreNote(Math.min(...model.totals)))}</p>
      <p>{t('compat.plain.threshold')}</p>
      <Plain lines={model.pairs.map((p) => doshaPlain(p.result))} testId="compat-dosha-plain" />
      <Plain
        lines={model.mangal.matches.map(
          (m) => `${t(MANGAL_PLAIN[m.classical.state])} ${t(POPULAR_PLAIN[m.popular.state])}`,
        )}
        testId="compat-mangal-plain"
      />
    </div>
  );
}

/** The match: total of 36, eight kootas, raw doshas, cited exceptions, mangal (classical vs popular). */
export function CompatView({
  model,
  names,
}: {
  model: CompatModel;
  names: readonly [string, string];
}) {
  const several = model.pairs.length > 1;
  const totalText = model.totals.map(fmtScore).join(` ${t('compat.or')} `);
  return (
    <div className="flex flex-col gap-6" data-testid="compat-result">
      <Card>
        <CardHeader>
          <CardTitle>{t('compat.totalTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="font-serif text-3xl font-semibold" data-testid="compat-total">
            {model.totals.length > 1
              ? t('compat.totalUncertain', { total: totalText, max: 36 })
              : t('compat.total', { total: totalText, max: 36 })}
          </p>
          <h3 className="font-serif text-lg font-semibold">{t('compat.impactTitle')}</h3>
          <CompatImpact model={model} />
        </CardContent>
      </Card>

      <Chevron summary={t('compat.detailChevron')} testId="compat-detail">
        <p className="text-base">{t('compat.explain')}</p>
        <p className="text-sm text-muted-foreground">{t('compat.roles')}</p>
        <Card>
          <CardHeader>
            <CardTitle>{t('compat.kootasTitle')}</CardTitle>
            {several ? <CardDescription>{t('compat.severalPairs')}</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {several ? (
              <>
                <table className="w-full border-collapse text-sm" data-testid="pair-table">
                  <caption className="sr-only">{t('compat.pairCaption')}</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('compat.timeOf', { name: names[0] })}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {t('compat.timeOf', { name: names[1] })}
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        {t('compat.totalCol')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.pairs.map((p) => (
                      <tr
                        key={`${p.groom.fromLocal}-${p.bride.fromLocal}`}
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-2 pr-3 tabular-nums">{fmtSpan(p.groom)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmtSpan(p.bride)}</td>
                        <td className="py-2 font-semibold tabular-nums">
                          {t('compat.scoreOf', { score: fmtScore(p.result.total), max: 36 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {model.pairs.map((p, i) => (
                  <details
                    key={`${p.groom.fromLocal}-${p.bride.fromLocal}`}
                    open={i === 0}
                    className="rounded-lg border border-border"
                  >
                    <summary className="cursor-pointer px-4 py-2.5 font-semibold">
                      {t('compat.pairSummary', {
                        g: fmtSpan(p.groom),
                        b: fmtSpan(p.bride),
                        total: fmtScore(p.result.total),
                      })}
                    </summary>
                    <div className="px-4 pb-4">
                      <PairDetail pair={p} names={names} />
                    </div>
                  </details>
                ))}
              </>
            ) : model.pairs[0] ? (
              <PairDetail pair={model.pairs[0]} names={names} />
            ) : null}
          </CardContent>
        </Card>

        <section aria-labelledby="mangal-heading" className="flex flex-col gap-3">
          <h2 id="mangal-heading" className="font-serif text-2xl font-semibold">
            {t('mangal.title')}
          </h2>
          <Mangal model={model} names={names} />
        </section>
      </Chevron>
    </div>
  );
}
