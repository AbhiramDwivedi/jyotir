import type { Period } from '@jyotir/predict/src/api';
import {
  changeWindow,
  dashaChanges,
  fmtInstantBounds,
  lordChain,
  zonedParts,
  type Zone,
} from '../../lib/dasha-view';
import { fmtDate } from '../../lib/report-model';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { t } from '../../i18n';

/**
 * "Dasha changes: this year and next": the period running as of the as-of date, then every
 * mahadasha, antardasha and pratyantar change from 1 January of the as-of year to 31 December of
 * the next, each with its exact date-time and the lords before and after.
 */
export function DashaChanges({
  periods,
  current,
  asOfIso,
  zone,
  min,
  max,
  onAsOfChange,
  list = true,
}: {
  /** The full Vimshottari period list (MD, AD, PD) of the shown birth-time segment. */
  periods: readonly Period[];
  /** The MD, AD and PD covering the as-of date. */
  current: readonly [Period, Period, Period];
  asOfIso: string;
  zone: Zone;
  /** Earliest and latest as-of dates the control accepts (the birth date and the cycle end). */
  min: string;
  max: string;
  onAsOfChange?: ((iso: string) => void) | undefined;
  /** Show the change list; the year section hides it because its timeline merges the changes. */
  list?: boolean;
}) {
  const changes = dashaChanges(periods, asOfIso, zone, min);
  const { fromMs } = changeWindow(asOfIso, zone);
  const year = Number(asOfIso.slice(0, 4));
  return (
    <Card data-testid="dasha-changes">
      <CardHeader>
        <CardTitle as="h3">{t('report.changes.title')}</CardTitle>
        <CardDescription>
          {t('report.changes.note', {
            from: year,
            to: year + 1,
            zone: zonedParts(fromMs, zone).label,
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {onAsOfChange ? (
          <div className="no-print flex flex-col gap-1">
            <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
              {t('report.asOf.label')}
              <input
                type="date"
                data-testid="asof-input"
                className="rounded-md border border-border bg-card px-2 py-1 text-sm"
                value={asOfIso}
                min={min}
                max={max}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v !== '' && v >= min && v <= max) onAsOfChange(v);
                }}
              />
            </label>
            <span className="text-xs text-muted-foreground">{t('report.asOf.hint')}</span>
          </div>
        ) : null}
        <p className="text-sm" data-testid="dasha-now">
          <span className="font-semibold">
            {t('report.changes.now', { date: fmtDate(asOfIso) })}
          </span>{' '}
          {current
            .map((p) =>
              t('report.changes.nowItem', {
                lord: p.lord,
                level: t(`dasha.level.${p.level}`),
                until: fmtInstantBounds(p.end, zone),
              }),
            )
            .join(', ')}
        </p>
        {!list ? null : changes.length === 0 ? (
          <p className="text-sm">{t('report.changes.none')}</p>
        ) : (
          <ol className="flex flex-col gap-1.5" data-testid="dasha-change-list">
            {changes.map((c) => (
              <li
                key={c.to.start.earliest}
                data-level={c.level}
                className={
                  'flex flex-col gap-0.5 rounded border-l-4 px-3 py-1.5 text-sm sm:flex-row sm:justify-between sm:gap-4 ' +
                  (c.level === 'MD'
                    ? 'border-primary bg-primary/10 font-semibold'
                    : c.level === 'AD'
                      ? 'border-accent-foreground/60 bg-accent'
                      : 'border-border')
                }
              >
                <span className="tabular-nums">{fmtInstantBounds(c.at, zone)}</span>
                <span>
                  {t('report.changes.change', {
                    level: t(`dasha.level.${c.level}`),
                    from: lordChain(c.from),
                    to: lordChain(c.to),
                  })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
