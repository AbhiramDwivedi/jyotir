import type { Period } from '@jyotir/predict/src/api';
import { fmtDuration, fmtInstantBounds, startLabel, type Zone } from '../../lib/dasha-view';
import { periodStart, type MahaDasha } from '../../lib/report-model';
import { t } from '../../i18n';

/**
 * Whether the engine names this period as running at the as-of date (in some segment of the
 * birth window). Matched by level, lord and parent lords, and by overlapping in time because
 * lords repeat over the 120 years and, with an uncertain time, bounds differ between segments.
 */
const isCurrent = (p: Period, current: readonly Period[]): boolean =>
  current.some(
    (c) =>
      c.level === p.level &&
      c.lord === p.lord &&
      c.parentLords.join('/') === p.parentLords.join('/') &&
      // The same span of time, not a later cycle of the same lords.
      c.start.earliest < p.end.latest &&
      p.start.earliest < c.end.latest,
  );

/**
 * Vimshottari mahadashas; each expands to its antardashas and each of those to its pratyantars,
 * every one with exact start and end date-times and its duration. The as-of period of each level
 * is open and highlighted; with an uncertain birth time every period that is current for some
 * birth time in the window is marked; periods over before the birth are left out and the one
 * running at birth reads "from birth".
 */
export function DashaTimeline({
  tree,
  current,
  asOf,
  birthWindow,
  balance,
  zone,
}: {
  tree: readonly MahaDasha[];
  /** The as-of periods (MD, AD, PD) of every segment of the birth window. */
  current: readonly (readonly Period[])[];
  asOf: string;
  /** Earliest and latest possible birth instants (UTC). */
  birthWindow: readonly [string, string];
  /** The balance of the first mahadasha at birth, e.g. "3.2 years". */
  balance: string;
  /** The zone every date-time is shown in (the birth place's). */
  zone: Zone;
}) {
  const all = current.flat();
  const several = new Set(current.map((c) => c[0]?.lord)).size > 1;
  // The report starts at the birth (user feedback, 2026-11): a period over by the earliest
  // possible birth has no row; the one running at birth reads "from birth".
  const beforeBirth = (p: Period) => periodStart(p, birthWindow).kind === 'before-birth';
  /** One period's dates, start to end, and how long it lasts (when it starts after the birth). */
  const row = (p: Period) => {
    const start = periodStart(p, birthWindow);
    const from = startLabel(p, start, zone, balance, p.level);
    return {
      text: `${from} → ${fmtInstantBounds(p.end, zone)}`,
      dur: start.kind === 'date' ? fmtDuration(p.start.earliest, p.end.earliest) : undefined,
    };
  };
  return (
    <ol className="flex flex-col gap-2" data-testid="dasha-timeline">
      {tree.map(({ md, antardashas, pratyantars }) => {
        if (beforeBirth(md)) return null;
        const now = isCurrent(md, all);
        const mdRow = row(md);
        return (
          <li key={`${md.lord}-${md.start.earliest}`}>
            <details
              className="group rounded-lg border border-border bg-card open:bg-secondary/40"
              data-level="MD"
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
                <span className="text-sm text-muted-foreground tabular-nums">
                  <span data-testid="md-dates">{mdRow.text}</span>
                  {mdRow.dur ? <span data-testid="md-dur"> · {mdRow.dur}</span> : null}
                </span>
              </summary>
              <ul className="flex flex-col gap-1 px-4 pb-3">
                {antardashas.map((ad, i) => {
                  if (beforeBirth(ad)) return null;
                  const cur = isCurrent(ad, all);
                  const adRow = row(ad);
                  return (
                    <li key={`${ad.lord}-${ad.start.earliest}`}>
                      <details
                        className={'rounded px-2 py-1 text-sm ' + (cur ? 'bg-accent' : '')}
                        data-level="AD"
                        open={cur}
                      >
                        <summary
                          className={
                            'flex cursor-pointer flex-wrap justify-between gap-2 ' +
                            (cur ? 'font-semibold' : '')
                          }
                        >
                          <span>
                            {md.lord}/{ad.lord}
                          </span>
                          <span
                            className={cur ? 'tabular-nums' : 'text-muted-foreground tabular-nums'}
                          >
                            {adRow.text}
                            {adRow.dur ? ` · ${adRow.dur}` : ''}
                          </span>
                        </summary>
                        <ul className="mt-1 flex flex-col gap-0.5 border-l border-border pl-3">
                          {(pratyantars[i] ?? []).map((pd) => {
                            if (beforeBirth(pd)) return null;
                            const pdCur = isCurrent(pd, all);
                            const pdRow = row(pd);
                            return (
                              <li
                                key={`${pd.lord}-${pd.start.earliest}`}
                                data-level="PD"
                                className={
                                  'flex flex-wrap justify-between gap-2 rounded px-2 py-0.5 text-xs ' +
                                  (pdCur ? 'bg-primary/15 font-semibold' : 'text-muted-foreground')
                                }
                              >
                                <span>
                                  {md.lord}/{ad.lord}/{pd.lord}
                                </span>
                                <span className="tabular-nums">
                                  {pdRow.text}
                                  {pdRow.dur ? ` · ${pdRow.dur}` : ''}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </details>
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
