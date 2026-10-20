import type { Period } from '@jyotir/predict/src/api';
import { fmtBounds, periodStart, type MahaDasha, type PeriodStart } from '../../lib/report-model';
import { t } from '../../i18n';

/**
 * The period covering the as-of date. Matched by level, lord and parent lords plus the as-of date
 * (lords repeat after 120 years; with an uncertain time, start bounds differ between segments).
 */
const isCurrent = (p: Period, current: readonly Period[], asOfIso: string): boolean =>
  current.some(
    (c) =>
      c.level === p.level &&
      c.lord === p.lord &&
      c.parentLords.join('/') === p.parentLords.join('/'),
  ) &&
  p.start.earliest.slice(0, 10) <= asOfIso &&
  asOfIso < p.end.latest.slice(0, 10);

function startText(s: PeriodStart, balance: string, md: boolean): string {
  if (s.kind === 'date') return s.text;
  if (s.kind === 'before-birth') return t('dasha.beforeBirth');
  if (s.kind === 'from-birth-until') return t('dasha.fromBirthUntil', { date: s.latest });
  return md ? t('dasha.fromBirth', { balance }) : t('dasha.adFromBirth');
}

/**
 * Vimshottari mahadashas; each expands to its antardashas. The as-of period is highlighted; with
 * an uncertain birth time every period that is current for some birth time in the window is
 * marked, and periods that began before the birth read "from birth" (or "before birth").
 */
export function DashaTimeline({
  tree,
  current,
  asOf,
  asOfIso,
  birthWindow,
  balance,
}: {
  tree: readonly MahaDasha[];
  /** The as-of periods (MD, AD, PD) of every segment of the birth window. */
  current: readonly (readonly Period[])[];
  asOf: string;
  asOfIso: string;
  /** Earliest and latest possible birth instants (UTC). */
  birthWindow: readonly [string, string];
  /** The balance of the first mahadasha at birth, e.g. "3.2 years". */
  balance: string;
}) {
  const all = current.flat();
  const several = new Set(current.map((c) => c[0]?.lord)).size > 1;
  return (
    <ol className="flex flex-col gap-2" data-testid="dasha-timeline">
      {tree.map(({ md, antardashas }) => {
        const now = isCurrent(md, all, asOfIso);
        const start = periodStart(md, birthWindow);
        return (
          <li key={`${md.lord}-${md.start.earliest}`}>
            <details
              className="group rounded-lg border border-border bg-card open:bg-secondary/40"
              open={now}
            >
              <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                <span className="font-semibold">
                  {t('dasha.md', { lord: md.lord })}
                  {now ? ' ' : null}
                  {now ? (
                    <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                      {several
                        ? t('dasha.asOfPossible', { date: asOf })
                        : t('dasha.asOf', { date: asOf })}
                    </span>
                  ) : null}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums" data-testid="md-dates">
                  {startText(start, balance, true)} → {fmtBounds(md.end)}
                </span>
              </summary>
              <ul className="grid gap-1 px-4 pb-3 sm:grid-cols-2">
                {antardashas.map((ad) => {
                  const cur = isCurrent(ad, all, asOfIso);
                  return (
                    <li
                      key={`${ad.lord}-${ad.start.earliest}`}
                      className={
                        'flex justify-between gap-2 rounded px-2 py-1 text-sm ' +
                        (cur ? 'bg-accent font-semibold' : '')
                      }
                    >
                      <span>
                        {md.lord}/{ad.lord}
                      </span>
                      <span className={cur ? 'tabular-nums' : 'text-muted-foreground tabular-nums'}>
                        {startText(periodStart(ad, birthWindow), balance, false)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
