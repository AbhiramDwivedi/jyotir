import { t } from '../../i18n';
import type { OtherDashaModel, OtherDashaPeriodView } from '../../lib/other-dasha-model';

const TH = 'py-2 pr-3 font-medium';

const years = (p: OtherDashaPeriodView): string =>
  t('dasha.other.years', { n: p.years.toFixed(p.years < 1 ? 2 : 1) });

/**
 * Ashtottari, Yogini and the Jaimini rashi dashas Chara and Narayana: the mahadasha and
 * antardasha at the as-of date and the next few mahadashas, beside the Vimshottari timeline.
 */
export function OtherDashas({ model }: { model: OtherDashaModel }) {
  return (
    <section className="flex flex-col gap-2" data-testid="other-dashas">
      <h3 className="text-sm font-semibold">{t('dasha.other.title')}</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">{t('dasha.other.title')}</caption>
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th scope="col" className={TH}>
                {t('dasha.other.system')}
              </th>
              <th scope="col" className={TH}>
                {t('dasha.other.current')}
              </th>
              <th scope="col" className={TH}>
                {t('dasha.other.next')}
              </th>
            </tr>
          </thead>
          <tbody>
            {model.rows.map((r) => (
              <tr
                key={r.system}
                className="border-b border-border align-top"
                data-system={r.system}
              >
                <th scope="row" className="py-2 pr-3 text-left font-medium">
                  {t(`dasha.other.name.${r.system}`)}
                  {r.applies === false ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t('dasha.other.ashtottariNotApplicable')}
                    </span>
                  ) : null}
                  {r.varies ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t('dasha.other.varies')}
                    </span>
                  ) : null}
                </th>
                <td className="py-2 pr-3">
                  {r.md === undefined || r.ad === undefined ? (
                    t('dasha.other.beyond')
                  ) : (
                    <>
                      <span className="block">
                        {t('dasha.other.mdUntil', {
                          name: r.md.name,
                          years: years(r.md),
                          end: r.md.end,
                        })}
                      </span>
                      <span className="block text-muted-foreground">
                        {t('dasha.other.adUntil', { name: r.ad.name, end: r.ad.end })}
                      </span>
                    </>
                  )}
                </td>
                <td className="py-2 pr-3">
                  <ul>
                    {r.next.map((p) => (
                      <li key={`${p.name}-${p.start}`}>
                        {t('dasha.other.from', { name: p.name, years: years(p), start: p.start })}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t('dasha.other.rashiNote')}</p>
      {model.rashiAbsent ? (
        <p className="text-xs text-muted-foreground">{t('dasha.other.rashiAbsent')}</p>
      ) : null}
    </section>
  );
}
