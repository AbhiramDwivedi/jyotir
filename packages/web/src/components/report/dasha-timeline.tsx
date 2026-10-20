import type { Period } from '@jyotir/predict/src/api';
import { fmtBounds, type MahaDasha } from '../../lib/report-model';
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

/** Vimshottari mahadashas; each expands to its antardashas. The as-of period is highlighted. */
export function DashaTimeline({
  tree,
  current,
  asOf,
  asOfIso,
}: {
  tree: readonly MahaDasha[];
  current: readonly Period[];
  asOf: string;
  asOfIso: string;
}) {
  return (
    <ol className="flex flex-col gap-2" data-testid="dasha-timeline">
      {tree.map(({ md, antardashas }) => {
        const now = isCurrent(md, current, asOfIso);
        return (
          <li key={`${md.lord}-${md.start.earliest}`}>
            <details
              className="group rounded-lg border border-border bg-card open:bg-secondary/40"
              open={now}
            >
              <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                <span className="font-semibold">
                  {t('dasha.md', { lord: md.lord })}
                  {now ? (
                    <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                      {t('dasha.asOf', { date: asOf })}
                    </span>
                  ) : null}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {fmtBounds(md.start)} → {fmtBounds(md.end)}
                </span>
              </summary>
              <ul className="grid gap-1 px-4 pb-3 sm:grid-cols-2">
                {antardashas.map((ad) => {
                  const cur = isCurrent(ad, current, asOfIso);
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
                        {fmtBounds(ad.start)}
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
